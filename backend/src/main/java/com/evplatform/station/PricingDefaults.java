package com.evplatform.station;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Module 4 pricing data for stations that do not have it yet: databases created before Module 4 and the
 * demo stations from {@link StationSeeder}. Only empty fields are filled, so owner-set prices are never
 * overwritten and running it on every start is safe.
 *
 * <ul>
 *   <li>Peak hours follow the usual Pakistani evening peak: public stations 5–10 PM (+25 %),
 *       businesses 6–11 PM (+15 %), home chargers have no peak pricing.</li>
 *   <li>A few demo stations bill per minute or per session so all three pricing models can be shown.</li>
 * </ul>
 */
@Component
@Order(20)
public class PricingDefaults implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PricingDefaults.class);

    private record Special(PricingModel model, String price) {}

    /** Demo stations (by name) with a non per-kWh pricing model. */
    private static final Map<String, Special> SPECIAL = Map.of(
            "F-7 Markaz Café Charge", new Special(PricingModel.PER_MINUTE, "12"),
            "Packages Mall EV Bay", new Special(PricingModel.PER_MINUTE, "14"),
            "Shahrah-e-Faisal Business Tower", new Special(PricingModel.PER_MINUTE, "10"),
            "Serene Gym & Spa Charging", new Special(PricingModel.FIXED, "900"),
            "E-11 Home Charger (Ahmed)", new Special(PricingModel.FIXED, "1200"));

    private final StationRepository stations;

    public PricingDefaults(StationRepository stations) {
        this.stations = stations;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int changed = 0;
        for (Station s : stations.findAllWithDetails()) {
            if (apply(s)) {
                changed++;
            }
        }
        if (changed > 0) {
            log.info("Added Module 4 pricing (models + peak hours) to {} stations", changed);
        }
    }

    /** Fills missing pricing fields. Returns true if anything changed. */
    static boolean apply(Station s) {
        boolean changed = false;
        if (s.getPeakMultiplier() == null) {
            switch (s.getCategory()) {
                case PUBLIC -> setPeak(s, "17:00", "22:00", "1.25");
                case BUSINESS -> setPeak(s, "18:00", "23:00", "1.15");
                case HOME -> s.setPeakMultiplier(BigDecimal.ONE); // no peak pricing
            }
            changed = true;
        }
        Special special = SPECIAL.get(s.getName());
        for (Charger c : s.getChargers()) {
            if (c.hasPricingModel()) {
                continue;
            }
            // Per-minute / fixed pricing only for AC (Type 2) points; DC fast chargers stay per kWh.
            if (special != null && (special.model() == PricingModel.FIXED || !c.getConnectorType().isDc())) {
                c.setPricingModel(special.model());
                if (special.model() == PricingModel.PER_MINUTE) {
                    c.setPricePerMinute(new BigDecimal(special.price()));
                } else {
                    c.setSessionPrice(new BigDecimal(special.price()));
                }
            } else {
                c.setPricingModel(PricingModel.PER_KWH);
            }
            changed = true;
        }
        return changed;
    }

    private static void setPeak(Station s, String start, String end, String multiplier) {
        s.setPeakStart(LocalTime.parse(start));
        s.setPeakEnd(LocalTime.parse(end));
        s.setPeakMultiplier(new BigDecimal(multiplier));
    }
}
