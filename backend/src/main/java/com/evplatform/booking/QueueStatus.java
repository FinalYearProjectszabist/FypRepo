package com.evplatform.booking;

/** WAITING → NOTIFIED (a charger is offered) → BOOKED, or LEFT / EXPIRED. */
public enum QueueStatus {
    WAITING,
    NOTIFIED,
    BOOKED,
    LEFT,
    EXPIRED;

    public boolean isActive() {
        return this == WAITING || this == NOTIFIED;
    }
}
