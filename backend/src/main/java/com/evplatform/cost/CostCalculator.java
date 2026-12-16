package com.evplatform.cost;

import com.evplatform.compatibility.ChargerMatch;
import com.evplatform.compatibility.CompatibilityRules;
import com.evplatform.station.Charger;
import com.evplatform.station.PricingModel;
import com.evplatform.station.Station;
import com.evplatform.vehicle.Vehicle;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalTime;

/**
 * Module 4 — Cost Calculator (pure maths, no database).
 *
 * <ol>
 *   <li><b>Required kWh:</b> battery capacity × (target − current) %. Charging loses some energy as heat, so the
 *       charger delivers more than the battery stores: ÷ 0.92 on DC, ÷ 0.88 on AC.</li>
 *   <li><b>Time:</b> at the speed this car can really take (Compatibility Engine). DC fast charging slows
 *       down above 80 %, so that part runs at 35 % of the speed (85 % below 80 %); AC stays near full speed.</li>
 *   <li><b>Peak / off-peak:</b> the session is walked minute by minute; minutes inside the station's peak
 *       window cost price × peak multiplier.</li>
 *   <li><b>Pricing model:</b> per kWh (energy × rate), per minute (minutes × rate), or fixed per session.</li>
 * </ol>
 */
public final class CostCalculator {

    static final double DC_EFFICIENCY = 0.92;
    static final double AC_EFFICIENCY = 0.88;
    static final int TAPER_FROM_PERCENT = 80;
    static final double DC_FACTOR_LOW = 0.85;
    static final double DC_FACTOR_HIGH = 0.35;
    static final double AC_FACTOR = 0.95;
    /** Safety cap for the minute-by-minute walk (a full 10 → 100 % on 3 kW AC is well under this). */
    private static final int MAX_MINUTES = 48 * 60;

    private CostCalculator() {}

    /**
     * @param batteryKwh   energy stored in the battery (current → target)
     * @param energyKwh    energy the charger delivers (what per-kWh billing charges for)
     * @param minutes      total charging time
     * @param peakMinutes  minutes inside the peak window
     * @param peakEnergyKwh energy delivered during peak minutes
     * @param cost         total price in PKR, rounded to whole rupees
     * @param peakSurcharge extra PKR caused by peak hours (0 if none)
     */
    public record Estimate(
            boolean compatible,
            String note,
            BigDecimal effectivePowerKw,
            PricingModel pricingModel,
            BigDecimal batteryKwh,
            BigDecimal energyKwh,
            int minutes,
            int peakMinutes,
            BigDecimal peakEnergyKwh,
            BigDecimal cost,
            BigDecimal peakSurcharge) {}

    public static Estimate estimate(Vehicle vehicle, Charger charger, Station station,
                                    int currentPercent, int targetPercent, LocalTime start) {
        if (targetPercent <= currentPercent) {
            throw new IllegalArgumentException("Target battery must be higher than current battery");
        }
        ChargerMatch match = CompatibilityRules.match(vehicle, charger);
        PricingModel model = charger.getPricingModel();
        double capacity = vehicle.getBatteryCapacityKwh().doubleValue();
        double batteryKwh = capacity * (targetPercent - currentPercent) / 100.0;
        if (!match.compatible()) {
            return new Estimate(false, match.note(), null, model, kwh(batteryKwh), null, 0, 0, null, null, null);
        }

        boolean dc = charger.getConnectorType().isDc();
        double efficiency = dc ? DC_EFFICIENCY : AC_EFFICIENCY;
        double power = match.effectivePowerKw().doubleValue();

        // Battery energy below and above the 80 % taper point.
        int split = Math.max(currentPercent, Math.min(targetPercent, TAPER_FROM_PERCENT));
        double lowBattery = capacity * (split - currentPercent) / 100.0;
        double highBattery = capacity * (targetPercent - split) / 100.0;
        double lowPower = power * (dc ? DC_FACTOR_LOW : AC_FACTOR);
        double highPower = power * (dc ? DC_FACTOR_HIGH : AC_FACTOR);

        // Walk the session minute by minute so the peak window is applied exactly.
        double lowLeft = lowBattery / efficiency;   // charger energy still to deliver, low part
        double highLeft = highBattery / efficiency; // … above 80 %
        double energy = 0;
        double peakEnergy = 0;
        int minutes = 0;
        int peakMinutes = 0;
        LocalTime clock = start;
        while ((lowLeft > 1e-9 || highLeft > 1e-9) && minutes < MAX_MINUTES) {
            double kwhThisMinute;
            if (lowLeft > 1e-9) {
                kwhThisMinute = Math.min(lowLeft, lowPower / 60.0);
                lowLeft -= kwhThisMinute;
            } else {
                kwhThisMinute = Math.min(highLeft, highPower / 60.0);
                highLeft -= kwhThisMinute;
            }
            boolean peak = station.isPeakAt(clock);
            energy += kwhThisMinute;
            minutes++;
            if (peak) {
                peakEnergy += kwhThisMinute;
                peakMinutes++;
            }
            clock = clock.plusMinutes(1);
        }

        double multiplier = station.hasPeakPricing() ? station.getPeakMultiplier().doubleValue() : 1.0;
        double cost;
        double surcharge;
        switch (model) {
            case PER_MINUTE -> {
                double rate = charger.getPricePerMinute().doubleValue();
                cost = (minutes - peakMinutes) * rate + peakMinutes * rate * multiplier;
                surcharge = peakMinutes * rate * (multiplier - 1);
            }
            case FIXED -> {
                cost = charger.getSessionPrice().doubleValue();
                surcharge = 0;
            }
            default -> {
                double rate = charger.getPricePerKwh().doubleValue();
                cost = (energy - peakEnergy) * rate + peakEnergy * rate * multiplier;
                surcharge = peakEnergy * rate * (multiplier - 1);
            }
        }
        return new Estimate(true, match.note(), match.effectivePowerKw(), model, kwh(batteryKwh), kwh(energy),
                minutes, peakMinutes, kwh(peakEnergy), rupees(cost), rupees(surcharge));
    }

    /** Human readable price, e.g. "Rs 72/kWh", "Rs 12/min", "Rs 900 per session". */
    public static String priceLabel(Charger c) {
        return switch (c.getPricingModel()) {
            case PER_MINUTE -> "Rs " + plain(c.getPricePerMinute()) + "/min";
            case FIXED -> "Rs " + plain(c.getSessionPrice()) + " per session";
            case PER_KWH -> "Rs " + plain(c.getPricePerKwh()) + "/kWh";
        };
    }

    private static String plain(BigDecimal v) {
        return v.stripTrailingZeros().toPlainString();
    }

    private static BigDecimal kwh(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal rupees(double v) {
        return BigDecimal.valueOf(v).setScale(0, RoundingMode.HALF_UP);
    }
}
