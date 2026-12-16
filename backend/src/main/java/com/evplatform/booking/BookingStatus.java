package com.evplatform.booking;

/** Life of a booking: CONFIRMED → CHARGING (checked in) → COMPLETED, or CANCELLED / NO_SHOW. */
public enum BookingStatus {
    CONFIRMED,
    CHARGING,
    COMPLETED,
    CANCELLED,
    NO_SHOW;

    public boolean isActive() {
        return this == CONFIRMED || this == CHARGING;
    }
}
