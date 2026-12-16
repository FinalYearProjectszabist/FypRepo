package com.evplatform.station;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.LocalDate;
import java.util.Objects;

/** A day the host's charger is not available (holiday, travel…). */
@Embeddable
public class BlockedDate {

    @Column(name = "blocked_date", nullable = false)
    private LocalDate date;

    @Column(length = 100)
    private String reason;

    protected BlockedDate() {}

    public BlockedDate(LocalDate date, String reason) {
        this.date = date;
        this.reason = reason;
    }

    public LocalDate getDate() { return date; }
    public String getReason() { return reason; }

    @Override
    public boolean equals(Object o) {
        return o instanceof BlockedDate b && date.equals(b.date);
    }

    @Override
    public int hashCode() {
        return Objects.hash(date);
    }
}
