package com.evplatform.booking;

/** Module 5 policy numbers in one place (minutes unless stated). */
public final class BookingRules {

    /** Slot grid shown to drivers. */
    public static final int SLOT_STEP = 30;
    /** Session length is the Cost Calculator time rounded up to this. */
    public static final int ROUND_TO = 15;
    public static final int MAX_SESSION = 12 * 60;
    public static final int MAX_DAYS_AHEAD = 7;
    public static final int MAX_UPCOMING_BOOKINGS = 3;
    public static final int MAX_RESCHEDULES = 2;

    /** Check-in opens this long before the slot … */
    public static final int CHECK_IN_EARLY = 10;
    /** … and a booking with no check-in this long after the start becomes NO_SHOW. */
    public static final int NO_SHOW_AFTER = 15;
    /** Reminder sent this long before the slot. */
    public static final int REMINDER_BEFORE = 30;
    /** Cancelling later than this before the start is marked as a late cancellation. */
    public static final int FREE_CANCEL_BEFORE = 30;

    /** Still plugged in this long after the slot ended = overstay (first warning goes out at the end). */
    public static final int OVERSTAY_GRACE = 10;

    /** A charger marked OCCUPIED by the station without a booking (walk-in) is assumed busy this long. */
    public static final int WALK_IN_BUSY = 30;
    /** A queue driver whose turn came has this long to book the offered charger. */
    public static final int QUEUE_CLAIM = 10;
    /** A charger must be free at least this long to be offered to the queue. */
    public static final int MIN_FREE_WINDOW = 15;

    private BookingRules() {}

    public static int roundUp(int minutes) {
        int m = Math.max(ROUND_TO, ((minutes + ROUND_TO - 1) / ROUND_TO) * ROUND_TO);
        return Math.min(m, MAX_SESSION);
    }

    /** Days after a completed session in which the driver can rate it (Module 6). */
    public static final int REVIEW_WINDOW_DAYS = 14;
}
