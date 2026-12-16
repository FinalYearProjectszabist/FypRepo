package com.evplatform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.evplatform.config.TimeConfig;
import com.evplatform.mail.MailService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.ZonedDateTime;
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

/** Module 4 against the seeded stations, clock fixed at 18:00 Pakistan time (inside peak hours). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CostIntegrationTest {

    @TestConfiguration
    static class Evening {
        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(ZonedDateTime.of(2026, 10, 16, 18, 0, 0, 0, TimeConfig.PAKISTAN).toInstant(),
                    TimeConfig.PAKISTAN);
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

    private String driver(String email) throws Exception {
        call(post("/api/auth/signup"), null, """
                {"fullName":"Huzaifa Bilal","email":"%s","password":"Str0ng@Pass","phone":"03001234567","role":"DRIVER"}
                """.formatted(email), 201);
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(mail).sendVerificationCode(eq(email), anyString(), code.capture(), anyLong());
        call(post("/api/auth/verify-email"), null, "{\"email\":\"%s\",\"code\":\"%s\"}".formatted(email, code.getValue()), 200);
        return call(post("/api/auth/login"), null, "{\"email\":\"%s\",\"password\":\"Str0ng@Pass\"}".formatted(email), 200)
                .get("accessToken").asText();
    }

    private long station(String token, String q) throws Exception {
        return call(get("/api/stations?q=" + q), token, null, 200).get("results").get(0).get("id").asLong();
    }

    private static JsonNode byConnector(JsonNode estimates, String type) {
        for (JsonNode e : estimates) {
            if (e.get("connectorType").asText().equals(type)) return e;
        }
        return null;
    }

    @Test
    void preChargeCostPreview() throws Exception {
        String token = driver("huzaifa@test.com");
        long byd = call(post("/api/vehicles"), token, """
                {"make":"BYD","model":"Atto 3","year":2024,"batteryCapacityKwh":60.48,"connectorType":"CCS2",
                 "maxAcPowerKw":7,"maxDcPowerKw":88,"rangeKm":420,"currentBatteryPercent":30}
                """, 201).get("id").asLong();
        long blue = station(token, "blue area");

        // Station details now carry pricing + peak window (17:00–22:00, it's 18:00 → peak now)
        JsonNode detail = call(get("/api/stations/" + blue), token, null, 200);
        assertThat(detail.get("peak").get("peakNow").asBoolean()).isTrue();
        assertThat(detail.get("chargers").get(0).get("priceLabel").asText()).isEqualTo("Rs 105/kWh");

        // Defaults: current = vehicle's 30 %, target 80 %, start = now (18:00)
        JsonNode res = call(post("/api/cost/estimate"), token,
                "{\"vehicleId\":%d,\"stationId\":%d}".formatted(byd, blue), 200);
        assertThat(res.get("currentPercent").asInt()).isEqualTo(30);
        assertThat(res.get("targetPercent").asInt()).isEqualTo(80);
        assertThat(res.get("batteryKwh").decimalValue()).isEqualByComparingTo("30.24");   // 60.48 × 50 %
        assertThat(res.get("startTime").asText()).isEqualTo("18:00:00");
        assertThat(res.get("peak").get("startsInPeak").asBoolean()).isTrue();

        JsonNode estimates = res.get("estimates");
        assertThat(estimates).hasSize(4);
        JsonNode chademo = byConnector(estimates, "CHADEMO");
        assertThat(chademo.get("compatible").asBoolean()).isFalse();
        assertThat(chademo.get("cost").isNull()).isTrue();

        JsonNode ac = byConnector(estimates, "TYPE2");
        assertThat(ac.get("effectivePowerKw").decimalValue()).isEqualByComparingTo("7");
        assertThat(ac.get("energyKwh").decimalValue()).isGreaterThan(res.get("batteryKwh").decimalValue()); // losses
        assertThat(ac.get("peakSurcharge").decimalValue().signum()).isPositive();

        // Cheapest = AC (Rs 72/kWh), fastest = a CCS2 DC bay
        assertThat(res.get("cheapestChargerId").asLong()).isEqualTo(ac.get("chargerId").asLong());
        long fastest = res.get("fastestChargerId").asLong();
        for (JsonNode e : estimates) {
            if (e.get("chargerId").asLong() == fastest) {
                assertThat(e.get("connectorType").asText()).isEqualTo("CCS2");
                assertThat(e.get("minutes").asInt()).isLessThan(ac.get("minutes").asInt());
            }
        }

        // Charging is cheaper after 22:00 → off-peak tip
        JsonNode tip = res.get("offPeakTip");
        assertThat(tip.get("startTime").asText()).isEqualTo("22:00:00");
        assertThat(tip.get("savings").decimalValue().signum()).isPositive();

        // Off-peak start time: no surcharge at all
        JsonNode morning = call(post("/api/cost/estimate"), token, """
                {"vehicleId":%d,"stationId":%d,"chargerId":%d,"currentPercent":20,"targetPercent":60,"startTime":"09:00"}
                """.formatted(byd, blue, ac.get("chargerId").asLong()), 200);
        assertThat(morning.get("estimates")).hasSize(1);
        assertThat(morning.get("estimates").get(0).get("peakMinutes").asInt()).isZero();
        assertThat(morning.get("offPeakTip").isNull()).isTrue();

        // Per-minute station (F-7 café) and fixed-price station (Serene Gym)
        JsonNode cafe = call(post("/api/cost/estimate"), token,
                "{\"vehicleId\":%d,\"stationId\":%d,\"startTime\":\"10:00\"}".formatted(byd, station(token, "f-7 markaz")), 200);
        JsonNode cafeAc = cafe.get("estimates").get(0);
        assertThat(cafeAc.get("pricingModel").asText()).isEqualTo("PER_MINUTE");
        assertThat(cafeAc.get("cost").asInt()).isEqualTo(cafeAc.get("minutes").asInt() * 12);

        JsonNode gym = call(post("/api/cost/estimate"), token,
                "{\"vehicleId\":%d,\"stationId\":%d}".formatted(byd, station(token, "serene")), 200);
        for (JsonNode e : gym.get("estimates")) {
            if (e.get("compatible").asBoolean()) {
                assertThat(e.get("pricingModel").asText()).isEqualTo("FIXED");
                assertThat(e.get("cost").asInt()).isEqualTo(900);
            }
        }

        // Validation + ownership
        call(post("/api/cost/estimate"), token, """
                {"vehicleId":%d,"stationId":%d,"currentPercent":70,"targetPercent":50}
                """.formatted(byd, blue), 400);
        call(post("/api/cost/estimate"), token, """
                {"vehicleId":%d,"stationId":%d,"startTime":"25:99"}
                """.formatted(byd, blue), 400);
        call(post("/api/cost/estimate"), token, "{\"vehicleId\":%d,\"stationId\":%d,\"chargerId\":999999}"
                .formatted(byd, blue), 404);
        String other = driver("other4@test.com");
        call(post("/api/cost/estimate"), other, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(byd, blue), 404);
        call(post("/api/cost/estimate"), null, "{\"vehicleId\":%d,\"stationId\":%d}".formatted(byd, blue), 401);
    }
}
