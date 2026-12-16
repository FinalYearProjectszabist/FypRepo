package com.evplatform.booking;

import com.evplatform.notification.NotificationService;
import com.evplatform.notification.NotificationType;
import com.evplatform.station.Station;
import com.evplatform.user.User;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Module 5 background checks, run every minute by {@link BookingScheduler}:
 * reminders, no-shows, overstay detection and queue offers.
 */
@Service
public class BookingJobs {

    private static final Logger log = LoggerFactory.getLogger(BookingJobs.class);

    private final BookingRepository bookings;
    private final AvailabilityService availability;
    private final QueueService queue;
    private final NotificationService notifications;

    public BookingJobs(BookingRepository bookings, AvailabilityService availability, QueueService queue,
                       NotificationService notifications) {
        this.bookings = bookings;
        this.availability = availability;
        this.queue = queue;
        this.notifications = notifications;
    }

    @Transactional
    public void runAll() {
        LocalDateTime now = availability.now();
        int r = sendReminders(now);
        int n = releaseNoShows(now);
        int o = detectOverstays(now);
        queue.expireAndDispatch();
        if (r + n + o > 0) {
            log.info("Booking jobs: {} reminders, {} no-shows, {} overstay alerts", r, n, o);
        }
    }

    /** Booking Confirmation and Reminder: one reminder ~30 minutes before the slot. */
    int sendReminders(LocalDateTime now) {
        var due = bookings.findByStatusAndReminderSentAtIsNullAndStartAtBetween(BookingStatus.CONFIRMED, now,
                now.plusMinutes(BookingRules.REMINDER_BEFORE));
        for (Booking b : due) {
            b.setReminderSentAt(now);
            notifications.notify(b.getUser(), NotificationType.BOOKING_REMINDER,
                    "Charging at " + BookingService.TIME.format(b.getStartAt()) + " · " + b.getStation().getName(),
                    "Reminder: your slot starts at " + BookingService.TIME.format(b.getStartAt()) + ". Check in from "
                            + BookingService.TIME.format(b.getStartAt().minusMinutes(BookingRules.CHECK_IN_EARLY))
                            + "; the slot is released if you haven't checked in by "
                            + BookingService.TIME.format(b.getStartAt().plusMinutes(BookingRules.NO_SHOW_AFTER))
                            + ".\n\n" + BookingService.summary(b),
                    b.getId());
        }
        return due.size();
    }

    /** Not checked in 15 minutes after the start → slot released (unless the charger was blocked by an overstay). */
    int releaseNoShows(LocalDateTime now) {
        Map<Long, Station> freed = new LinkedHashMap<>();
        var late = bookings.findByStatusAndStartAtBefore(BookingStatus.CONFIRMED, now.minusMinutes(BookingRules.NO_SHOW_AFTER));
        int count = 0;
        for (Booking b : late) {
            boolean blocked = bookings.findBusy(b.getStation().getId(), now, now.plusMinutes(1)).stream()
                    .anyMatch(x -> x.getStatus() == BookingStatus.CHARGING && x.getCharger().getId().equals(b.getCharger().getId()));
            if (blocked) continue;
            b.setStatus(BookingStatus.NO_SHOW);
            freed.put(b.getStation().getId(), b.getStation());
            count++;
            notifications.notify(b.getUser(), NotificationType.NO_SHOW, "Booking released · " + b.getReference(),
                    "You didn't check in within " + BookingRules.NO_SHOW_AFTER + " minutes of your slot ("
                            + BookingService.DAY_TIME.format(b.getStartAt()) + "), so the charger was released for other drivers.",
                    b.getId());
        }
        bookings.flush();
        freed.values().forEach(queue::dispatch);
        return count;
    }

    /**
     * Overstay Detection Alert: at the end of the slot the driver is warned; after the grace period it becomes an
     * overstay alert, and the next driver booked on that charger (and the station owner) are told about the delay.
     */
    int detectOverstays(LocalDateTime now) {
        int count = 0;
        for (Booking b : bookings.findByStatusAndEndAtLessThanEqual(BookingStatus.CHARGING, now)) {
            String place = b.getStation().getName() + ", " + b.getCharger().getLabel();
            if (b.getOverstayWarnedAt() == null) {
                b.setOverstayWarnedAt(now);
                count++;
                notifications.notify(b.getUser(), NotificationType.OVERSTAY_WARNING, "Your charging slot has ended",
                        "Your slot at " + place + " ended at " + BookingService.TIME.format(b.getEndAt())
                                + ". Please finish charging and unplug within " + BookingRules.OVERSTAY_GRACE
                                + " minutes — other drivers may be waiting.", b.getId());
            }
            if (b.getOverstayAlertedAt() == null && !now.isBefore(b.getEndAt().plusMinutes(BookingRules.OVERSTAY_GRACE))) {
                b.setOverstayAlertedAt(now);
                count++;
                int over = b.overstayAt(now);
                notifications.notify(b.getUser(), NotificationType.OVERSTAY_ALERT, "Overstay: " + over + " minutes over your slot",
                        "You are still plugged in at " + place + ", " + over + " minutes after your slot ended. Please move"
                                + " your car now so the next driver can charge.", b.getId());
                bookings.findFirstByChargerIdAndStatusAndStartAtGreaterThanEqualOrderByStartAtAsc(
                                b.getCharger().getId(), BookingStatus.CONFIRMED, now.minusMinutes(BookingRules.NO_SHOW_AFTER))
                        .filter(next -> next.getStartAt().isBefore(now.plusHours(1)))
                        .ifPresent(next -> notifications.notify(next.getUser(), NotificationType.CHARGER_DELAYED,
                                "Your charger may be delayed",
                                b.getCharger().getLabel() + " at " + b.getStation().getName() + " is still in use by the"
                                        + " previous driver. Your booking " + next.getReference() + " is kept, and the slot will"
                                        + " not be released while the charger is blocked.", next.getId()));
                User owner = b.getStation().getOwner();
                if (owner != null) {
                    notifications.notify(owner, NotificationType.OVERSTAY_ALERT, "Overstay at " + place,
                            "Booking " + b.getReference() + " is " + over + " minutes past its slot and still plugged in.",
                            b.getId());
                }
            }
        }
        return count;
    }
}
