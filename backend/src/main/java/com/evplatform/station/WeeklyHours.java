package com.evplatform.station;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Objects;

/** One opening window on a weekday (Module 6 — Home Charger Availability Calendar). 23:59 = until midnight. */
@Embeddable
public class WeeklyHours {

    @Enumerated(EnumType.STRING)
    @Column(name = "day_of_week", nullable = false, length = 10)
    private DayOfWeek day;

    @Column(name = "opens_at", nullable = false)
    private LocalTime opensAt;

    @Column(name = "closes_at", nullable = false)
    private LocalTime closesAt;

    protected WeeklyHours() {}

    public WeeklyHours(DayOfWeek day, LocalTime opensAt, LocalTime closesAt) {
        this.day = day;
        this.opensAt = opensAt;
        this.closesAt = closesAt;
    }

    public boolean covers(DayOfWeek d, LocalTime t) {
        return day == d && !t.isBefore(opensAt) && (t.isBefore(closesAt) || closesAt.equals(LocalTime.of(23, 59)));
    }

    public DayOfWeek getDay() { return day; }
    public LocalTime getOpensAt() { return opensAt; }
    public LocalTime getClosesAt() { return closesAt; }

    @Override
    public boolean equals(Object o) {
        return o instanceof WeeklyHours w && day == w.day && opensAt.equals(w.opensAt) && closesAt.equals(w.closesAt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(day, opensAt, closesAt);
    }
}
