package com.evplatform.cost;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.PricingModel;
import com.evplatform.station.Station;
import com.evplatform.vehicle.ConnectorType;
import com.evplatform.vehicle.Vehicle;
import java.math.BigDecimal;
import java.time.LocalTime;
import org.junit.jupiter.api.Test;

class CostCalculatorTest {

    private static final LocalTime NOON = LocalTime.NOON;

    private static Vehicle car(double batteryKwh) {
        Vehicle v = new Vehicle();
        v.setMake("Test");
        v.setModel("EV");
        v.setBatteryCapacityKwh(BigDecimal.valueOf(batteryKwh));
        v.setConnectorType(ConnectorType.CCS2);
        v.setMaxAcPowerKw(BigDecimal.valueOf(7));
        v.setMaxDcPowerKw(BigDecimal.valueOf(100));
        return v;
    }

    private static Charger charger(ConnectorType type, double kw, double perKwh) {
        return new Charger("Bay", type, BigDecimal.valueOf(kw), BigDecimal.valueOf(perKwh), ChargerStatus.AVAILABLE);
    }

    private static Station station(String peakStart, String peakEnd, double multiplier) {
        Station s = new Station();
        if (peakStart != null) {
            s.setPeakStart(LocalTime.parse(peakStart));
            s.setPeakEnd(LocalTime.parse(peakEnd));
            s.setPeakMultiplier(BigDecimal.valueOf(multiplier));
        }
        return s;
    }

    @Test
    void perKwhOffPeak() {
        // 60 kWh car, 20 → 80 % = 36 kWh in the battery; DC loses 8 % → 39.13 kWh billed.
        // 60 kW charger × 0.85 = 51 kW → 39.13 / 51 h = 46.04 min → 47 min.
        var e = CostCalculator.estimate(car(60), charger(ConnectorType.CCS2, 60, 50), station(null, null, 1),
                20, 80, NOON);
        assertThat(e.compatible()).isTrue();
        assertThat(e.batteryKwh()).isEqualByComparingTo("36.00");
        assertThat(e.energyKwh()).isEqualByComparingTo("39.13");
        assertThat(e.minutes()).isEqualTo(47);
        assertThat(e.peakMinutes()).isZero();
        assertThat(e.cost()).isEqualByComparingTo("1957");       // 39.13 × 50
        assertThat(e.peakSurcharge()).isEqualByComparingTo("0");
    }

    @Test
    void dcSlowsDownAbove80Percent() {
        Charger dc = charger(ConnectorType.CCS2, 60, 50);
        Station s = station(null, null, 1);
        int below = CostCalculator.estimate(car(60), dc, s, 50, 80, NOON).minutes();   // 30 % below the taper
        int above = CostCalculator.estimate(car(60), dc, s, 70, 100, NOON).minutes();  // 20 % of it above 80 %
        assertThat(above).isGreaterThan(below * 3 / 2);  // same 30 %, ~2× the time
    }

    @Test
    void peakMinutesCostMore() {
        // AC 7 kW × 0.95 = 6.65 kW; 50 → 60 % of 60 kWh = 6 kWh / 0.88 = 6.82 kWh → 62 min.
        // Start 16:30, peak from 17:00 ×1.25 → 30 min off-peak (3.325 kWh) + 32 min peak (3.49 kWh).
        Station s = station("17:00", "22:00", 1.25);
        var e = CostCalculator.estimate(car(60), charger(ConnectorType.TYPE2, 7, 40), s, 50, 60, LocalTime.of(16, 30));
        assertThat(e.minutes()).isEqualTo(62);
        assertThat(e.peakMinutes()).isEqualTo(32);
        assertThat(e.cost()).isEqualByComparingTo("308");          // 3.325×40 + 3.49×40×1.25
        assertThat(e.peakSurcharge()).isEqualByComparingTo("35");  // 3.49×40×0.25

        // Same session in the morning: no surcharge, cheaper
        var morning = CostCalculator.estimate(car(60), charger(ConnectorType.TYPE2, 7, 40), s, 50, 60, LocalTime.of(9, 0));
        assertThat(morning.peakMinutes()).isZero();
        assertThat(morning.cost()).isEqualByComparingTo("273");    // 6.82 × 40
    }

    @Test
    void peakWindowPastMidnight() {
        Station s = station("22:00", "02:00", 1.5);
        assertThat(s.isPeakAt(LocalTime.of(23, 0))).isTrue();
        assertThat(s.isPeakAt(LocalTime.of(1, 59))).isTrue();
        assertThat(s.isPeakAt(LocalTime.of(2, 0))).isFalse();
        assertThat(s.isPeakAt(LocalTime.NOON)).isFalse();
    }

    @Test
    void perMinuteAndFixedPricing() {
        Charger perMin = charger(ConnectorType.TYPE2, 7, 40);
        perMin.setPricingModel(PricingModel.PER_MINUTE);
        perMin.setPricePerMinute(BigDecimal.valueOf(12));
        var m = CostCalculator.estimate(car(60), perMin, station(null, null, 1), 50, 60, NOON);
        assertThat(m.pricingModel()).isEqualTo(PricingModel.PER_MINUTE);
        assertThat(m.cost()).isEqualByComparingTo("744");          // 62 min × 12
        assertThat(CostCalculator.priceLabel(perMin)).isEqualTo("Rs 12/min");

        Charger fixed = charger(ConnectorType.TYPE2, 7, 40);
        fixed.setPricingModel(PricingModel.FIXED);
        fixed.setSessionPrice(BigDecimal.valueOf(900));
        var f = CostCalculator.estimate(car(60), fixed, station("17:00", "22:00", 1.25), 10, 90, LocalTime.of(18, 0));
        assertThat(f.cost()).isEqualByComparingTo("900");          // same price whatever the time or energy
        assertThat(f.peakSurcharge()).isEqualByComparingTo("0");
        assertThat(CostCalculator.priceLabel(fixed)).isEqualTo("Rs 900 per session");

        // A model whose rate is missing falls back to per kWh
        Charger broken = charger(ConnectorType.TYPE2, 7, 40);
        broken.setPricingModel(PricingModel.PER_MINUTE);
        assertThat(broken.getPricingModel()).isEqualTo(PricingModel.PER_KWH);
        assertThat(CostCalculator.priceLabel(broken)).isEqualTo("Rs 40/kWh");
    }

    @Test
    void incompatibleChargerAndBadInput() {
        var e = CostCalculator.estimate(car(60), charger(ConnectorType.CHADEMO, 50, 50), station(null, null, 1),
                20, 80, NOON);
        assertThat(e.compatible()).isFalse();
        assertThat(e.cost()).isNull();
        assertThat(e.batteryKwh()).isEqualByComparingTo("36.00");

        assertThatThrownBy(() -> CostCalculator.estimate(car(60), charger(ConnectorType.CCS2, 60, 50),
                station(null, null, 1), 80, 80, NOON)).isInstanceOf(IllegalArgumentException.class);
    }
}
