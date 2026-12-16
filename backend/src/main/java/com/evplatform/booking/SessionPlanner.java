package com.evplatform.booking;

import com.evplatform.common.ApiException;
import com.evplatform.cost.CostCalculator;
import com.evplatform.station.Charger;
import com.evplatform.station.Station;
import com.evplatform.vehicle.Vehicle;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.springframework.http.HttpStatus;

/** Session length and price for a booking, from the Cost Calculator (Module 4). */
final class SessionPlanner {

    record Battery(int current, int target) {}

    record Plan(int minutes, LocalDateTime end, BigDecimal energyKwh, BigDecimal cost) {}

    private SessionPlanner() {}

    /** Same defaults as the Cost Calculator: the car's saved level → 80 % (100 % if already ≥ 80 %). */
    static Battery battery(Vehicle v, Integer current, Integer target) {
        int c = current != null ? current : v.getCurrentBatteryPercent();
        int t = target != null ? target : (c >= 80 ? 100 : 80);
        if (c >= 100) {
            throw ApiException.badRequest("The battery is already full");
        }
        if (t <= c) {
            throw ApiException.badRequest("Target battery must be higher than current battery (" + c + "%)");
        }
        return new Battery(c, t);
    }

    static Plan plan(Vehicle v, Charger c, Station s, Battery b, LocalDateTime start) {
        CostCalculator.Estimate e = CostCalculator.estimate(v, c, s, b.current(), b.target(), start.toLocalTime());
        if (!e.compatible()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INCOMPATIBLE", c.getLabel() + ": " + e.note());
        }
        int minutes = BookingRules.roundUp(e.minutes());
        return new Plan(minutes, start.plusMinutes(minutes), e.energyKwh(), e.cost());
    }

    /** Open for the whole session (checked every 15 minutes and at the last minute)? */
    static boolean openThroughout(Station s, LocalDateTime start, LocalDateTime end) {
        if (s.isOpen24Hours() && !s.usesCalendar() && s.getBlockedDates().isEmpty()) {
            return true;
        }
        for (LocalDateTime t = start; t.isBefore(end); t = t.plusMinutes(15)) {
            if (!s.isOpenAt(t)) {
                return false;
            }
        }
        return s.isOpenAt(end.minusMinutes(1));
    }
}
