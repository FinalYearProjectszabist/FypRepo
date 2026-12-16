package com.evplatform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.evplatform.booking.BookingJobs;
import com.evplatform.config.TimeConfig;
import com.evplatform.mail.MailService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Module 5 end to end on the seeded Blue Area hub, with a clock the test moves forward. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookingIntegrationTest {

    /** Clock the test can move. */
    static class MovableClock extends Clock {
        private Instant now;

        MovableClock(LocalDateTime start) {
            now = start.atZone(TimeConfig.PAKISTAN).toInstant();
        }

        void set(String localDateTime) {
            now = LocalDateTime.parse(localDateTime).atZone(TimeConfig.PAKISTAN).toInstant();
        }

        @Override public ZoneId getZone() { return TimeConfig.PAKISTAN; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    static final MovableClock CLOCK = new MovableClock(LocalDateTime.parse("2026-10-16T10:00"));

    @TestConfiguration
    static class Config {
        @Bean
        @Primary
        Clock movableClock() {
            return CLOCK;
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired BookingJobs jobs;
    @MockitoBean MailService mail;

    private JsonNode call(MockHttpServletRequestBuilder req, String token, String body, int expect) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(body);
        String res = mvc.perform(req).andExpect(status().is(expect)).andReturn().getResponse().getContentAsString();
        return res.isEmpty() ? null : mapper.readTree(res);
    }

    private String driver(String email) throws Exception {
        call(post("/api/auth/signup"), null, """
                {"fullName":"Saif Arain","email":"%s","password":"Str0ng@Pass","phone":"03001234567","role":"DRIVER"}
                """.formatted(email), 201);
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(mail).sendVerificationCode(eq(email), anyString(), code.capture(), anyLong());
        call(post("/api/auth/verify-email"), null, "{\"email\":\"%s\",\"code\":\"%s\"}".formatted(email, code.getValue()), 200);
        return call(post("/api/auth/login"), null, "{\"email\":\"%s\",\"password\":\"Str0ng@Pass\"}".formatted(email), 200)
                .get("accessToken").asText();
    }

    private long byd(String token) throws Exception {
        return call(post("/api/vehicles"), token, """
                {"make":"BYD","model":"Atto 3","year":2024,"batteryCapacityKwh":60.48,"connectorType":"CCS2",
                 "maxAcPowerKw":7,"maxDcPowerKw":88,"rangeKm":420,"currentBatteryPercent":30}
                """, 201).get("id").asLong();
    }

    private JsonNode book(String token, long vehicle, long station, long charger, String start, int expect) throws Exception {
        return call(post("/api/bookings"), token, """
                {"vehicleId":%d,"stationId":%d,"chargerId":%d,"startAt":"%s"}
                """.formatted(vehicle, station, charger, start), expect);
    }

    private static List<String> types(JsonNode notifications) {
        List<String> list = new ArrayList<>();
        notifications.get("items").forEach(n -> list.add(n.get("type").asText()));
        return list;
    }

    private static JsonNode charger(JsonNode availability, String label) {
        for (JsonNode c : availability.get("chargers")) if (c.get("label").asText().equals(label)) return c;
        throw new AssertionError(label);
    }

    @Test
    void bookingAndQueueEndToEnd() throws Exception {
        CLOCK.set("2026-10-16T10:00");
        String a = driver("saif@test.com");
        String b = driver("haider5@test.com");
        long carA = byd(a);
        long carB = byd(b);
        long station = call(get("/api/stations?q=blue area"), a, null, 200).get("results").get(0).get("id").asLong();
        String avUrl = "/api/availability/stations/" + station;

        // ---- Real Time Availability Check
        JsonNode av = call(get(avUrl), a, null, 200);
        assertThat(charger(av, "Bay 1").get("state").asText()).isEqualTo("FREE");
        assertThat(charger(av, "Bay 2").get("state").asText()).isEqualTo("IN_USE");   // walk-in (seeded OCCUPIED)
        long bay1 = charger(av, "Bay 1").get("chargerId").asLong();
        long bay3 = charger(av, "Bay 3").get("chargerId").asLong();
        long bay4 = charger(av, "Bay 4").get("chargerId").asLong();

        // ---- Time Slot Booking: slots come from the Cost Calculator time (BYD 30→80 % at 88 kW = 27 min → 30)
        JsonNode slots = call(get("/api/bookings/slots?vehicleId=" + carA + "&stationId=" + station + "&chargerId=" + bay1),
                a, null, 200);
        JsonNode bay1Slots = slots.get("chargers").get(0);
        assertThat(bay1Slots.get("durationMinutes").asInt()).isEqualTo(30);
        assertThat(bay1Slots.get("slots").get(0).get("start").asText()).isEqualTo("2026-10-16T10:00:00");
        assertThat(slots.get("bookableDates")).hasSize(7);
        JsonNode chademo = call(get("/api/bookings/slots?vehicleId=" + carA + "&stationId=" + station + "&chargerId=" + bay3),
                a, null, 200).get("chargers").get(0);
        assertThat(chademo.get("compatible").asBoolean()).isFalse();
        book(a, carA, station, bay3, "2026-10-16T11:00", 400);                         // CHAdeMO doesn't fit

        // ---- Booking Confirmation
        JsonNode booking = book(a, carA, station, bay1, "2026-10-16T11:00", 201);
        long idA = booking.get("id").asLong();
        assertThat(booking.get("reference").asText()).matches("EV-[A-Z0-9]{6}");
        assertThat(booking.get("status").asText()).isEqualTo("CONFIRMED");
        assertThat(booking.get("endAt").asText()).isEqualTo("2026-10-16T11:30:00");
        assertThat(booking.get("estimatedCost").asInt()).isPositive();
        assertThat(types(call(get("/api/notifications"), a, null, 200))).contains("BOOKING_CONFIRMED");

        // Double booking is refused; back-to-back is fine; the slot shows as taken for others
        assertThat(book(b, carB, station, bay1, "2026-10-16T11:15", 409).get("code").asText()).isEqualTo("SLOT_TAKEN");
        long idB = book(b, carB, station, bay1, "2026-10-16T11:30", 201).get("id").asLong();
        JsonNode forB = call(get("/api/bookings/slots?vehicleId=" + carB + "&stationId=" + station + "&chargerId=" + bay1),
                b, null, 200).get("chargers").get(0).get("slots");
        for (JsonNode s : forB) {
            if (s.get("start").asText().equals("2026-10-16T11:00:00")) assertThat(s.get("available").asBoolean()).isFalse();
            if (s.get("start").asText().equals("2026-10-16T12:00:00")) assertThat(s.get("available").asBoolean()).isTrue();
        }
        // Same driver can't be in two places at once
        assertThat(book(a, carA, station, bay4, "2026-10-16T11:00", 409).get("code").asText()).isEqualTo("OVERLAP");
        book(a, carA, station, bay1, "2026-10-16T09:00", 400);                          // in the past

        // ---- Reschedule (11:00 → 12:00)
        JsonNode moved = call(put("/api/bookings/" + idA + "/reschedule"), a, "{\"startAt\":\"2026-10-16T12:00\"}", 200);
        assertThat(moved.get("startAt").asText()).isEqualTo("2026-10-16T12:00:00");
        assertThat(moved.get("rescheduleCount").asInt()).isEqualTo(1);
        assertThat(moved.get("reschedulesLeft").asInt()).isEqualTo(1);
        call(put("/api/bookings/" + idA + "/reschedule"), a, "{\"startAt\":\"2026-10-16T11:30\"}", 409);  // B's slot

        // Check-in only opens 10 minutes before
        assertThat(call(post("/api/bookings/" + idA + "/check-in"), a, null, 409).get("code").asText()).isEqualTo("TOO_EARLY");

        // ---- Reminder 30 min before, no-show 15 min after
        CLOCK.set("2026-10-16T11:35");
        jobs.runAll();
        assertThat(types(call(get("/api/notifications"), a, null, 200))).contains("BOOKING_REMINDER");
        CLOCK.set("2026-10-16T11:46");
        jobs.runAll();
        assertThat(call(get("/api/bookings/" + idB), b, null, 200).get("status").asText()).isEqualTo("NO_SHOW");
        assertThat(types(call(get("/api/notifications"), b, null, 200))).contains("NO_SHOW");

        // ---- Check in, then Overstay Detection Alert
        CLOCK.set("2026-10-16T11:55");
        JsonNode charging = call(post("/api/bookings/" + idA + "/check-in"), a, null, 200);
        assertThat(charging.get("status").asText()).isEqualTo("CHARGING");
        assertThat(charger(call(get(avUrl), a, null, 200), "Bay 1").get("state").asText()).isEqualTo("IN_USE");
        call(post("/api/bookings/" + idA + "/cancel"), a, null, 409);                    // can't cancel while charging

        CLOCK.set("2026-10-16T12:30");
        jobs.runAll();
        assertThat(types(call(get("/api/notifications"), a, null, 200))).contains("OVERSTAY_WARNING").doesNotContain("OVERSTAY_ALERT");
        CLOCK.set("2026-10-16T12:41");
        jobs.runAll();
        assertThat(types(call(get("/api/notifications"), a, null, 200))).contains("OVERSTAY_ALERT");
        JsonNode over = call(get("/api/bookings/" + idA), a, null, 200);
        assertThat(over.get("overstaying").asBoolean()).isTrue();
        assertThat(over.get("overstayMinutes").asInt()).isEqualTo(11);
        assertThat(charger(call(get(avUrl), a, null, 200), "Bay 1").get("state").asText()).isEqualTo("OVERSTAY");

        // ---- Virtual Queue: B takes Bay 4 (Type 2 AC), so nothing that fits a BYD is free
        String c = driver("queue-c@test.com");
        String d = driver("queue-d@test.com");
        long carC = byd(c);
        long carD = byd(d);
        assertThat(call(post("/api/queue"), c, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(carC, station), 409)
                .get("code").asText()).isEqualTo("CHARGER_FREE");                       // Bay 4 is free → book instead
        long idB4 = book(b, carB, station, bay4, "2026-10-16T12:41", 201).get("id").asLong();
        call(post("/api/bookings/" + idB4 + "/check-in"), b, null, 200);

        JsonNode qc = call(post("/api/queue"), c, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(carC, station), 201);
        assertThat(qc.get("position").asInt()).isEqualTo(1);
        assertThat(qc.get("status").asText()).isEqualTo("WAITING");
        assertThat(qc.get("estimatedWaitMinutes").asInt()).isBetween(1, 30);            // Bay 1 overstay ends soon
        JsonNode qd = call(post("/api/queue"), d, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(carD, station), 201);
        assertThat(qd.get("position").asInt()).isEqualTo(2);
        assertThat(qd.get("estimatedWaitMinutes").asInt()).isGreaterThan(qc.get("estimatedWaitMinutes").asInt());
        call(post("/api/queue"), d, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(carD, station), 409); // already queued
        assertThat(call(get(avUrl), a, null, 200).get("queueLength").asInt()).isEqualTo(2);

        // A unplugs → Bay 1 is offered to C (first in line) and held for 10 minutes
        CLOCK.set("2026-10-16T12:45");
        JsonNode done = call(post("/api/bookings/" + idA + "/finish"), a, null, 200);
        assertThat(done.get("status").asText()).isEqualTo("COMPLETED");
        assertThat(done.get("overstayMinutes").asInt()).isEqualTo(15);
        JsonNode myC = call(get("/api/queue/me"), c, null, 200).get("entry");
        assertThat(myC.get("status").asText()).isEqualTo("NOTIFIED");
        assertThat(myC.get("offeredChargerId").asLong()).isEqualTo(bay1);
        assertThat(myC.get("claimDeadline").asText()).isEqualTo("2026-10-16T12:55:00");
        assertThat(types(call(get("/api/notifications"), c, null, 200))).contains("QUEUE_TURN");
        assertThat(charger(call(get(avUrl), a, null, 200), "Bay 1").get("state").asText()).isEqualTo("HELD_FOR_QUEUE");
        assertThat(book(d, carD, station, bay1, "2026-10-16T12:45", 409).get("code").asText()).isEqualTo("SLOT_TAKEN");

        // C claims it → queue entry done, D moves up
        book(c, carC, station, bay1, "2026-10-16T12:45", 201);
        assertThat(call(get("/api/queue/me"), c, null, 200).get("entry").isNull()).isTrue();
        assertThat(call(get("/api/queue/me"), d, null, 200).get("entry").get("position").asInt()).isEqualTo(1);

        // B finishes on Bay 4 → offered to D, who doesn't respond → expires
        call(post("/api/bookings/" + idB4 + "/finish"), b, null, 200);
        JsonNode myD = call(get("/api/queue/me"), d, null, 200).get("entry");
        assertThat(myD.get("status").asText()).isEqualTo("NOTIFIED");
        assertThat(myD.get("offeredChargerId").asLong()).isEqualTo(bay4);
        CLOCK.set("2026-10-16T12:56");
        jobs.runAll();
        assertThat(call(get("/api/queue/me"), d, null, 200).get("entry").isNull()).isTrue();
        assertThat(types(call(get("/api/notifications"), d, null, 200))).contains("QUEUE_EXPIRED");

        // Bay 4 is free again → D is told to book directly; once it's taken D can queue and leave
        assertThat(call(post("/api/queue"), d, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(carD, station), 409)
                .get("code").asText()).isEqualTo("CHARGER_FREE");
        long idB4b = book(b, carB, station, bay4, "2026-10-16T12:56", 201).get("id").asLong();
        call(post("/api/bookings/" + idB4b + "/check-in"), b, null, 200);
        long entryD = call(post("/api/queue"), d, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(carD, station), 201)
                .get("id").asLong();
        call(delete("/api/queue/" + entryD), c, null, 404);                          // not C's entry
        call(delete("/api/queue/" + entryD), d, null, 204);
        assertThat(call(get("/api/queue/me"), d, null, 200).get("entry").isNull()).isTrue();
        call(post("/api/bookings/" + idB4b + "/finish"), b, null, 200);

        // ---- Cancel: free until 30 min before, late after that
        JsonNode tomorrow = book(a, carA, station, bay1, "2026-10-17T09:00", 201);
        JsonNode cancelled = call(post("/api/bookings/" + tomorrow.get("id").asLong() + "/cancel"), a,
                "{\"reason\":\"Plans changed\"}", 200);
        assertThat(cancelled.get("status").asText()).isEqualTo("CANCELLED");
        assertThat(cancelled.get("lateCancellation").asBoolean()).isFalse();
        assertThat(cancelled.get("cancelReason").asText()).isEqualTo("Plans changed");
        JsonNode soon = book(a, carA, station, bay1, "2026-10-16T13:30", 201);
        CLOCK.set("2026-10-16T13:10");
        assertThat(call(post("/api/bookings/" + soon.get("id").asLong() + "/cancel"), a, null, 200)
                .get("lateCancellation").asBoolean()).isTrue();

        // Reschedule limit (2)
        long r = book(a, carA, station, bay1, "2026-10-17T10:00", 201).get("id").asLong();
        call(put("/api/bookings/" + r + "/reschedule"), a, "{\"startAt\":\"2026-10-17T10:30\"}", 200);
        call(put("/api/bookings/" + r + "/reschedule"), a, "{\"startAt\":\"2026-10-17T11:00\",\"chargerId\":" + bay4 + "}", 200);
        assertThat(call(put("/api/bookings/" + r + "/reschedule"), a, "{\"startAt\":\"2026-10-17T12:00\"}", 409)
                .get("code").asText()).isEqualTo("RESCHEDULE_LIMIT");

        // Lists, notifications, ownership, auth
        JsonNode list = call(get("/api/bookings"), a, null, 200);
        assertThat(list.get("upcoming")).hasSize(1);
        assertThat(list.get("past").size()).isGreaterThanOrEqualTo(3);
        assertThat(call(get("/api/notifications"), a, null, 200).get("unread").asInt()).isPositive();
        call(post("/api/notifications/read-all"), a, null, 204);
        assertThat(call(get("/api/notifications"), a, null, 200).get("unread").asInt()).isZero();
        call(get("/api/bookings/" + r), b, null, 404);
        call(post("/api/bookings/" + r + "/cancel"), b, null, 404);
        call(get("/api/bookings"), null, null, 401);
        call(put("/api/bookings/" + r + "/reschedule"), a, "{}", 400);
        call(get("/api/bookings/slots?vehicleId=" + carA + "&stationId=" + station + "&date=2026-11-30"), a, null, 400);
        call(delete("/api/queue/999999"), a, null, 404);
    }
}
