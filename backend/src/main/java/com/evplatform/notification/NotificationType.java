package com.evplatform.notification;

public enum NotificationType {
    BOOKING_CONFIRMED,
    BOOKING_REMINDER,
    BOOKING_RESCHEDULED,
    BOOKING_CANCELLED,
    NO_SHOW,
    OVERSTAY_WARNING,
    OVERSTAY_ALERT,
    CHARGER_DELAYED,
    QUEUE_TURN,
    QUEUE_EXPIRED,
    // Module 6 — Charger Marketplace
    HOST_VERIFIED,
    HOST_REJECTED,
    HOST_NEW_BOOKING,
    NEW_REVIEW
}
