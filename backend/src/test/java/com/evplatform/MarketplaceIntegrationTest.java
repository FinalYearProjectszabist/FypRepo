package com.evplatform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.evplatform.BookingIntegrationTest.MovableClock;
import com.evplatform.mail.MailService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.LocalDateTime;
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

/** Module 6 — Charger Marketplace end to end: register → list → verify → calendar → book → rate → reply. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MarketplaceIntegrationTest {

    static final MovableClock CLOCK = new MovableClock(LocalDateTime.parse("2026-10-16T10:00"));

    @TestConfiguration
    static class Config {
        @Bean
        @Primary
        Clock marketplaceClock() {
            return CLOCK;
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @MockitoBean MailService mail;

    private JsonNode call(MockHttpServletRequestBuilder req, String token, String body, int expect) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(body);
        String res = mvc.perform(req).andExpect(status().is(expect)).andReturn().getResponse().getContentAsString();
        return res.isEmpty() ? null : mapper.readTree(res);
    }

    private String user(String name, String email, String role) throws Exception {
        call(post("/api/auth/signup"), null, """
                {"fullName":"%s","email":"%s","password":"Str0ng@Pass","phone":"03001234567","role":"%s"}
                """.formatted(name, email, role), 201);
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(mail).sendVerificationCode(eq(email), anyString(), code.capture(), anyLong());
        call(post("/api/auth/verify-email"), null, "{\"email\":\"%s\",\"code\":\"%s\"}".formatted(email, code.getValue()), 200);
        return login(email, "Str0ng@Pass");
    }

    private String login(String email, String password) throws Exception {
        return call(post("/api/auth/login"), null, "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password), 200)
                .get("accessToken").asText();
    }

    private static String code(JsonNode error) {
        return error.get("code").asText();
    }

    private static List<String> types(JsonNode notifications) {
        List<String> list = new ArrayList<>();
        notifications.get("items").forEach(n -> list.add(n.get("type").asText()));
        return list;
    }

    private static String listing(String chargers) {
        return """
                {"name":"Huzaifa's Home Charger","description":"Covered driveway, F-10","address":"House 12, Street 5, F-10/2",
                 "city":"Islamabad","latitude":33.6950,"longitude":73.0120,"facilities":["PARKING","CCTV"],
                 "chargers":[%s]}
                """.formatted(chargers);
    }

    static final String AC_7KW = """
            {"label":"Wallbox","connectorType":"TYPE2","powerKw":7,"pricingModel":"PER_KWH","price":60}""";

    @Test
    void marketplaceEndToEnd() throws Exception {
        CLOCK.set("2026-10-16T10:00");
        String host = user("Syed Huzaifa Bilal", "host6@test.com", "STATION_OWNER");
        String driver = user("Saif Ali Arain", "driver6@test.com", "DRIVER");
        String admin = login("admin@evplatform.local", "Admin@12345");

        // ---- Business Partner Registration / host profile
        assertThat(call(get("/api/host/profile"), host, null, 200).get("profile").isNull()).isTrue();
        assertThat(code(call(post("/api/host/listings"), host, listing(AC_7KW), 400))).isEqualTo("PROFILE_REQUIRED");
        call(get("/api/host/profile"), driver, null, 403);                       // drivers can't host
        String profile = """
                {"hostType":"HOME_OWNER","displayName":"Huzaifa's Garage","contactPhone":"03111234567",
                 "address":"House 12, Street 5, F-10/2","city":"Islamabad","about":"Happy to help EV drivers"%s}
                """;
        assertThat(code(call(put("/api/host/profile"), host, profile.formatted(""), 400))).isEqualTo("CNIC_REQUIRED");
        call(put("/api/host/profile"), host, profile.formatted(",\"cnic\":\"6110\""), 400);    // bad format
        JsonNode p = call(put("/api/host/profile"), host, profile.formatted(",\"cnic\":\"61101-1234567-1\""), 200);
        assertThat(p.at("/profile/status").asText()).isEqualTo("PENDING");
        assertThat(p.at("/profile/cnic").asText()).isEqualTo("61101-*******-1");

        // ---- Listing + Pricing Set rules
        assertThat(code(call(post("/api/host/listings"), host, listing("""
                {"label":"DC","connectorType":"CCS2","powerKw":60,"pricingModel":"PER_KWH","price":80}"""), 400)))
                .isEqualTo("HOME_CHARGER_LIMIT");
        assertThat(code(call(post("/api/host/listings"), host, listing("""
                {"label":"Wallbox","connectorType":"TYPE2","powerKw":7,"pricingModel":"PER_KWH","price":500}"""), 400)))
                .isEqualTo("PRICE_OUT_OF_RANGE");
        JsonNode created = call(post("/api/host/listings"), host, listing(AC_7KW + ","
                + "{\"label\":\"Socket\",\"connectorType\":\"TYPE2\",\"powerKw\":3.7,\"pricingModel\":\"PER_MINUTE\",\"price\":4}"), 201);
        long id = created.get("id").asLong();
        assertThat(created.get("category").asText()).isEqualTo("HOME");
        assertThat(created.get("verificationStatus").asText()).isEqualTo("PENDING");
        assertThat(created.get("visibilityNote").asText()).contains("verification");
        assertThat(created.get("weeklyHours")).hasSize(7);
        assertThat(created.get("chargers").get(1).get("pricePerKwh").decimalValue()).isEqualByComparingTo("72.07"); // 4·60/(3.7·0.9)

        // Hidden until verified: drivers don't see it, the host does
        assertThat(call(get("/api/stations?q=huzaifa"), driver, null, 200).get("total").asInt()).isZero();
        call(get("/api/stations/" + id), driver, null, 404);
        call(get("/api/stations/" + id), host, null, 200);

        // ---- Verification Badge
        JsonNode pending = call(get("/api/admin/hosts?status=PENDING"), admin, null, 200);
        long hostId = -1;
        for (JsonNode h : pending) if (h.get("userEmail").asText().equals("host6@test.com")) {
            hostId = h.get("id").asLong();
            assertThat(h.get("cnic").asText()).isEqualTo("61101-1234567-1");   // admins see it in full
            assertThat(h.get("listingCount").asInt()).isEqualTo(1);
        }
        assertThat(hostId).isPositive();
        call(post("/api/admin/hosts/" + hostId + "/verify"), host, null, 403);
        assertThat(call(post("/api/admin/hosts/" + hostId + "/verify"), admin, null, 200).get("status").asText())
                .isEqualTo("VERIFIED");
        JsonNode found = call(get("/api/stations?q=huzaifa"), driver, null, 200).get("results").get(0);
        assertThat(found.get("badge").asText()).isEqualTo("Verified host");
        assertThat(found.get("hoursToday").asText()).isEqualTo("08:00–22:00");
        JsonNode detail = call(get("/api/stations/" + id), driver, null, 200);
        assertThat(detail.at("/host/displayName").asText()).isEqualTo("Huzaifa's Garage");
        assertThat(detail.at("/host/verified").asBoolean()).isTrue();
        assertThat(types(call(get("/api/notifications"), host, null, 200))).contains("HOST_VERIFIED");
        // Editing without re-typing the CNIC keeps it; changing the verified identity is locked
        assertThat(call(put("/api/host/profile"), host, profile.formatted("").replace("Happy to help", "Glad to help"), 200)
                .at("/profile/status").asText()).isEqualTo("VERIFIED");
        assertThat(code(call(put("/api/host/profile"), host, profile.formatted(",\"cnic\":\"61101-7654321-1\""), 409)))
                .isEqualTo("VERIFIED_LOCKED");

        // ---- Availability Calendar
        assertThat(code(call(put("/api/host/listings/" + id + "/hours"), host, """
                {"windows":[{"day":"SATURDAY","opensAt":"09:00","closesAt":"13:00"},
                            {"day":"SATURDAY","opensAt":"12:00","closesAt":"18:00"}]}""", 400))).isEqualTo("OVERLAPPING_WINDOWS");
        StringBuilder week = new StringBuilder();
        for (String d : List.of("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY")) {
            week.append("{\"day\":\"%s\",\"opensAt\":\"18:00\",\"closesAt\":\"23:59\"},".formatted(d));
        }
        week.append("{\"day\":\"SATURDAY\",\"opensAt\":\"09:00\",\"closesAt\":\"13:00\"},")
            .append("{\"day\":\"SATURDAY\",\"opensAt\":\"15:00\",\"closesAt\":\"21:00\"}");
        JsonNode hours = call(put("/api/host/listings/" + id + "/hours"), host, "{\"windows\":[" + week + "]}", 200);
        assertThat(hours.get("windows")).hasSize(7);
        // Friday 10:00 → closed now (opens 18:00); Sunday closed all day
        found = call(get("/api/stations?q=huzaifa"), driver, null, 200).get("results").get(0);
        assertThat(found.get("openNow").asBoolean()).isFalse();
        assertThat(found.get("hoursToday").asText()).isEqualTo("18:00–24:00");

        long car = call(post("/api/vehicles"), driver, """
                {"make":"BYD","model":"Atto 3","year":2024,"batteryCapacityKwh":60.48,"connectorType":"CCS2",
                 "maxAcPowerKw":7,"maxDcPowerKw":88,"rangeKm":420,"currentBatteryPercent":60}
                """, 201).get("id").asLong();
        long wallbox = created.get("chargers").get(0).get("id").asLong();
        String booking = """
                {"vehicleId":%d,"stationId":%d,"chargerId":%d,"startAt":"%s","currentPercent":60,"targetPercent":70}""";

        // Blocked day: no slots, no bookings
        call(post("/api/host/listings/" + id + "/blocked"), host, "{\"date\":\"2026-10-17\",\"reason\":\"Family wedding\"}", 200);
        call(post("/api/bookings"), driver, booking.formatted(car, id, wallbox, "2026-10-17T09:30"), 400);
        JsonNode cal = call(get("/api/host/listings/" + id + "/calendar?month=2026-10"), host, null, 200);
        JsonNode oct17 = cal.get("days").get(16);
        assertThat(oct17.get("blocked").asBoolean()).isTrue();
        assertThat(oct17.get("hours").asText()).isEqualTo("Closed");
        assertThat(cal.get("days").get(17).get("hours").asText()).isEqualTo("Closed");   // Sunday
        call(delete("/api/host/listings/" + id + "/blocked/2026-10-17"), host, null, 200);

        // Outside the windows (13:00–15:00 gap) → refused; inside → booked
        call(post("/api/bookings"), driver, booking.formatted(car, id, wallbox, "2026-10-17T13:00"), 400);
        JsonNode b = call(post("/api/bookings"), driver, booking.formatted(car, id, wallbox, "2026-10-17T09:30"), 201);
        long bookingId = b.get("id").asLong();
        assertThat(types(call(get("/api/notifications"), host, null, 200))).contains("HOST_NEW_BOOKING");
        assertThat(code(call(post("/api/host/listings/" + id + "/blocked"), host, "{\"date\":\"2026-10-17\"}", 409)))
                .isEqualTo("BOOKINGS_ON_DATE");
        cal = call(get("/api/host/listings/" + id + "/calendar?month=2026-10"), host, null, 200);
        assertThat(cal.get("days").get(16).get("bookings").get(0).get("driverName").asText()).isEqualTo("Saif");

        // Other hosts can't touch it
        String other = user("Haider Baig", "host7@test.com", "STATION_OWNER");
        call(get("/api/host/listings/" + id), other, null, 404);
        call(get("/api/host/listings/" + id + "/calendar"), other, null, 404);

        // ---- Rating System
        assertThat(b.get("canReview").asBoolean()).isFalse();
        assertThat(code(call(post("/api/bookings/" + bookingId + "/review"), driver, "{\"stars\":5}", 400)))
                .isEqualTo("NOT_COMPLETED");
        CLOCK.set("2026-10-17T09:30");
        call(post("/api/bookings/" + bookingId + "/check-in"), driver, null, 200);
        CLOCK.set("2026-10-17T10:30");
        JsonNode done = call(post("/api/bookings/" + bookingId + "/finish"), driver, null, 200);
        assertThat(done.get("canReview").asBoolean()).isTrue();
        call(post("/api/bookings/" + bookingId + "/review"), driver, "{\"stars\":6}", 400);
        JsonNode review = call(post("/api/bookings/" + bookingId + "/review"), driver,
                "{\"stars\":4,\"comment\":\"Easy parking, friendly host\"}", 201);
        assertThat(review.get("authorName").asText()).isEqualTo("Saif A.");
        assertThat(code(call(post("/api/bookings/" + bookingId + "/review"), driver, "{\"stars\":5}", 409)))
                .isEqualTo("ALREADY_REVIEWED");
        JsonNode after = call(get("/api/bookings/" + bookingId), driver, null, 200);
        assertThat(after.get("canReview").asBoolean()).isFalse();
        assertThat(after.get("reviewStars").asInt()).isEqualTo(4);

        JsonNode reviews = call(get("/api/stations/" + id + "/reviews"), driver, null, 200);
        assertThat(reviews.get("rating").decimalValue()).isEqualByComparingTo("4.0");
        assertThat(reviews.get("reviewCount").asInt()).isEqualTo(1);
        assertThat(reviews.get("distribution").get(3).asLong()).isEqualTo(1);
        assertThat(types(call(get("/api/notifications"), host, null, 200))).contains("NEW_REVIEW");

        long reviewId = review.get("id").asLong();
        call(post("/api/host/reviews/" + reviewId + "/reply"), other, "{\"reply\":\"Hi\"}", 404);
        call(post("/api/host/reviews/" + reviewId + "/reply"), host, "{\"reply\":\"Thanks Saif, come again!\"}", 200);
        reviews = call(get("/api/stations/" + id + "/reviews"), driver, null, 200);
        assertThat(reviews.at("/reviews/0/ownerReply").asText()).isEqualTo("Thanks Saif, come again!");

        JsonNode mine = call(get("/api/host/listings"), host, null, 200);
        assertThat(mine.get("completedSessions").asInt()).isEqualTo(1);
        assertThat(mine.get("earnings").decimalValue()).isPositive();

        // ---- Pause / delete
        call(patch("/api/host/listings/" + id + "/listed"), host, "{\"listed\":false}", 200);
        assertThat(call(get("/api/stations?q=huzaifa"), driver, null, 200).get("total").asInt()).isZero();
        call(patch("/api/host/listings/" + id + "/listed"), host, "{\"listed\":true}", 200);
        assertThat(code(call(delete("/api/host/listings/" + id), host, null, 409))).isEqualTo("HAS_BOOKINGS");

        // ---- Business partner: rejected, then fixed
        String biz = """
                {"hostType":"BUSINESS","displayName":"Cafe Beans F-7","businessType":"CAFE","contactPhone":"03211234567",
                 "address":"Jinnah Super, F-7 Markaz","city":"Islamabad"%s}""";
        assertThat(code(call(put("/api/host/profile"), other, biz.formatted(""), 400))).isEqualTo("REGISTRATION_REQUIRED");
        long bizId = call(put("/api/host/profile"), other, biz.formatted(",\"registrationNumber\":\"1234567-8\""), 200)
                .at("/profile/id").asLong();
        JsonNode bizListing = call(post("/api/host/listings"), other, listing("""
                {"label":"DC 1","connectorType":"CCS2","powerKw":60,"pricingModel":"FIXED","price":1500}"""), 201);
        assertThat(bizListing.get("category").asText()).isEqualTo("BUSINESS");
        call(post("/api/admin/hosts/" + bizId + "/reject"), admin, "{\"note\":\"\"}", 400);
        call(post("/api/admin/hosts/" + bizId + "/reject"), admin, "{\"note\":\"NTN doesn't match the business name\"}", 200);
        JsonNode rejected = call(get("/api/host/listings"), other, null, 200).get("listings").get(0);
        assertThat(rejected.get("verificationStatus").asText()).isEqualTo("REJECTED");
        assertThat(types(call(get("/api/notifications"), other, null, 200))).contains("HOST_REJECTED");
        JsonNode resubmitted = call(put("/api/host/profile"), other, biz.formatted(",\"registrationNumber\":\"7654321-0\""), 200);
        assertThat(resubmitted.at("/profile/status").asText()).isEqualTo("PENDING");
        call(post("/api/admin/hosts/" + bizId + "/verify"), admin, null, 200);
        found = call(get("/api/stations?q=huzaifa&category=BUSINESS"), driver, null, 200).get("results").get(0);
        assertThat(found.get("badge").asText()).isEqualTo("Verified business");
    }
}
