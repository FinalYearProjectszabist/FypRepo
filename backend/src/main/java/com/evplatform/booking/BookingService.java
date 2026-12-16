package com.evplatform.booking;

import com.evplatform.booking.ChargerTimeline.Busy;
import com.evplatform.booking.SessionPlanner.Battery;
import com.evplatform.booking.SessionPlanner.Plan;
import com.evplatform.booking.dto.BookingDtos.BookingList;
import com.evplatform.booking.dto.BookingDtos.BookingResponse;
import com.evplatform.booking.dto.BookingDtos.CancelRequest;
import com.evplatform.booking.dto.BookingDtos.ChargerSlots;
import com.evplatform.booking.dto.BookingDtos.CreateBookingRequest;
import com.evplatform.booking.dto.BookingDtos.RescheduleRequest;
import com.evplatform.booking.dto.BookingDtos.Slot;
import com.evplatform.booking.dto.BookingDtos.SlotsQuery;
import com.evplatform.booking.dto.BookingDtos.SlotsResponse;
import com.evplatform.common.ApiException;
import com.evplatform.compatibility.ChargerMatch;
import com.evplatform.compatibility.CompatibilityRules;
import com.evplatform.cost.CostCalculator;
import com.evplatform.notification.NotificationService;
import com.evplatform.notification.NotificationType;
import com.evplatform.station.Charger;
import com.evplatform.station.ChargerRepository;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.Station;
import com.evplatform.station.StationRepository;
import com.evplatform.station.StationService;
import com.evplatform.station.StationStatus;
import com.evplatform.user.User;
import com.evplatform.user.UserRepository;
import com.evplatform.vehicle.Vehicle;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Module 5 — Time Slot Booking, Booking Confirmation, Cancel and Reschedule, check-in / finish. */
@Service
@Transactional
public class BookingService {

    static final DateTimeFormatter DAY_TIME = DateTimeFormatter.ofPattern("EEE d MMM, HH:mm", Locale.ENGLISH);
    static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm", Locale.ENGLISH);
    private static final String REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BookingRepository bookings;
    private final StationRepository stations;
    private final ChargerRepository chargers;
    private final UserRepository users;
    private final StationService stationService;
    private final AvailabilityService availability;
    private final QueueService queue;
    private final NotificationService notifications;

    public BookingService(BookingRepository bookings, StationRepository stations, ChargerRepository chargers,
                          UserRepository users, StationService stationService, AvailabilityService availability,
                          QueueService queue, NotificationService notifications) {
        this.bookings = bookings;
        this.stations = stations;
        this.chargers = chargers;
        this.users = users;
        this.stationService = stationService;
        this.availability = availability;
        this.queue = queue;
        this.notifications = notifications;
    }

    // ------------------------------------------------------------------ slots

    @Transactional(readOnly = true)
    public SlotsResponse slots(Long userId, SlotsQuery q) {
        Vehicle v = stationService.vehicleOf(userId, q.vehicleId());
        Station s = station(q.stationId());
        LocalDateTime now = availability.now();
        LocalDate today = now.toLocalDate();
        LocalDate date = q.date() != null ? q.date() : today;
        if (date.isBefore(today) || date.isAfter(today.plusDays(BookingRules.MAX_DAYS_AHEAD - 1))) {
            throw ApiException.badRequest("You can book up to " + BookingRules.MAX_DAYS_AHEAD + " days ahead");
        }
        Long exclude = null;
        if (q.rescheduleBookingId() != null) {
            exclude = own(userId, q.rescheduleBookingId()).getId();
        }
        Battery battery = SessionPlanner.battery(v, q.currentPercent(), q.targetPercent());
        String reason = s.getStatus() == StationStatus.OPERATIONAL ? null
                : "This station is " + (s.getStatus() == StationStatus.MAINTENANCE ? "under maintenance" : "offline")
                        + " — booking is paused.";

        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);
        Map<Long, ChargerTimeline> timelines = availability.timelines(s, dayStart.minusHours(12),
                dayEnd.plusMinutes(BookingRules.MAX_SESSION), exclude, userId);

        List<ChargerSlots> result = new ArrayList<>();
        for (Charger c : sorted(s)) {
            if (q.chargerId() != null && !c.getId().equals(q.chargerId())) continue;
            ChargerMatch m = CompatibilityRules.match(v, c);
            String priceLabel = CostCalculator.priceLabel(c);
            if (!m.compatible()) {
                result.add(new ChargerSlots(c.getId(), c.getLabel(), c.getConnectorType(), c.getPowerKw(), c.getStatus(),
                        priceLabel, false, m.note(), null, null, List.of()));
                continue;
            }
            Plan base = SessionPlanner.plan(v, c, s, battery, dayStart.withHour(12));
            List<Slot> slots = new ArrayList<>();
            ChargerTimeline t = timelines.get(c.getId());
            if (reason == null && !t.outOfService()) {
                for (LocalDateTime start = dayStart; start.isBefore(dayEnd); start = start.plusMinutes(BookingRules.SLOT_STEP)) {
                    if (start.isBefore(now)) continue;
                    LocalDateTime end = start.plusMinutes(base.minutes());
                    if (!SessionPlanner.openThroughout(s, start, end)) continue;
                    Plan p = SessionPlanner.plan(v, c, s, battery, start);
                    slots.add(new Slot(start, end, t.isFree(start, end), p.cost(), s.isPeakAt(start.toLocalTime())));
                }
            }
            result.add(new ChargerSlots(c.getId(), c.getLabel(), c.getConnectorType(), c.getPowerKw(), c.getStatus(),
                    priceLabel, true, m.note(), base.minutes(), base.energyKwh(), slots));
        }
        List<LocalDate> dates = new ArrayList<>();
        for (int i = 0; i < BookingRules.MAX_DAYS_AHEAD; i++) dates.add(today.plusDays(i));
        if (reason == null && noneFits(result)) {
            reason = "No charger at this station fits your " + v.getMake() + " " + v.getModel() + ".";
        }
        return new SlotsResponse(s.getId(), s.getName(), date, battery.current(), battery.target(), dates, reason, result);
    }

    private static boolean noneFits(List<ChargerSlots> list) {
        return !list.isEmpty() && list.stream().noneMatch(ChargerSlots::compatible);
    }

    // ------------------------------------------------------------------ create

    public BookingResponse create(Long userId, CreateBookingRequest req) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        Vehicle v = stationService.vehicleOf(userId, req.vehicleId());
        Station s = station(req.stationId());
        Charger c = lockCharger(s, req.chargerId());
        LocalDateTime now = availability.now();
        if (bookings.countByUserIdAndStatusAndStartAtAfter(userId, BookingStatus.CONFIRMED, now)
                >= BookingRules.MAX_UPCOMING_BOOKINGS) {
            throw new ApiException(HttpStatus.CONFLICT, "TOO_MANY_BOOKINGS",
                    "You can have at most " + BookingRules.MAX_UPCOMING_BOOKINGS + " upcoming bookings");
        }
        Battery battery = SessionPlanner.battery(v, req.currentPercent(), req.targetPercent());
        LocalDateTime start = startOf(req.startAt(), now);
        Plan plan = validateSlot(userId, v, s, c, battery, start, null, now);

        Booking b = new Booking();
        b.setReference(newReference());
        b.setUser(user);
        b.setVehicle(v);
        b.setStation(s);
        b.setCharger(c);
        b.setCreatedAt(now);
        b.setCurrentPercent(battery.current());
        b.setTargetPercent(battery.target());
        apply(b, start, plan);
        bookings.save(b);
        queue.markBooked(userId, s.getId());

        notifications.notify(user, NotificationType.BOOKING_CONFIRMED, "Booking confirmed · " + b.getReference(),
                "Your charging slot is booked.\n\n" + summary(b)
                        + "\n\nCheck in from " + TIME.format(start.minusMinutes(BookingRules.CHECK_IN_EARLY))
                        + ". If you don't check in by " + TIME.format(start.plusMinutes(BookingRules.NO_SHOW_AFTER))
                        + " the slot is released. Free cancellation until "
                        + TIME.format(start.minusMinutes(BookingRules.FREE_CANCEL_BEFORE)) + ".",
                b.getId());
        if (s.getOwner() != null) {
            notifications.notify(s.getOwner(), NotificationType.HOST_NEW_BOOKING, "New booking · " + s.getName(),
                    "A driver booked your charger.\n\n" + summary(b), b.getId());
        }
        return toResponse(b, now);
    }

    /** All booking rules for a slot; returns the session plan. */
    private Plan validateSlot(Long userId, Vehicle v, Station s, Charger c, Battery battery, LocalDateTime start,
                              Long excludeBookingId, LocalDateTime now) {
        if (start.isBefore(now.minusMinutes(5))) {
            throw ApiException.badRequest("This time has already passed — pick a later slot");
        }
        if (start.isAfter(now.plusDays(BookingRules.MAX_DAYS_AHEAD))) {
            throw ApiException.badRequest("You can book up to " + BookingRules.MAX_DAYS_AHEAD + " days ahead");
        }
        if (s.getStatus() != StationStatus.OPERATIONAL) {
            throw new ApiException(HttpStatus.CONFLICT, "STATION_UNAVAILABLE", "This station is not taking bookings right now");
        }
        if (c.getStatus() == ChargerStatus.OUT_OF_SERVICE) {
            throw new ApiException(HttpStatus.CONFLICT, "CHARGER_UNAVAILABLE", c.getLabel() + " is out of service");
        }
        Plan plan = SessionPlanner.plan(v, c, s, battery, start);
        if (!SessionPlanner.openThroughout(s, start, plan.end())) {
            throw ApiException.badRequest("The station is closed during part of this slot ("
                    + TIME.format(start) + "–" + TIME.format(plan.end()) + ")");
        }
        ChargerTimeline t = availability.timelines(s, start.minusHours(12), plan.end(), excludeBookingId, userId)
                .get(c.getId());
        var clash = t.firstClash(start, plan.end());
        if (clash.isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "SLOT_TAKEN", clashMessage(c, clash.get()));
        }
        if (bookings.userHasOverlap(userId, excludeBookingId == null ? -1 : excludeBookingId,
                EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.CHARGING), start, plan.end())) {
            throw new ApiException(HttpStatus.CONFLICT, "OVERLAP", "You already have a booking at that time");
        }
        return plan;
    }

    private static String clashMessage(Charger c, Busy b) {
        String when = TIME.format(b.start()) + "–" + TIME.format(b.end());
        return switch (b.kind()) {
            case BOOKED -> c.getLabel() + " is already booked " + when + ". Pick another slot.";
            case QUEUE_HOLD -> c.getLabel() + " is held for the next driver in the queue until " + TIME.format(b.end()) + ".";
            default -> c.getLabel() + " is in use until about " + TIME.format(b.end()) + ". Pick a later slot.";
        };
    }

    // ------------------------------------------------------------------ manage

    @Transactional(readOnly = true)
    public BookingList list(Long userId) {
        LocalDateTime now = availability.now();
        List<Booking> all = bookings.findByUserIdOrderByStartAtDesc(userId);
        List<BookingResponse> upcoming = all.stream().filter(b -> b.getStatus().isActive())
                .sorted(Comparator.comparing(Booking::getStartAt)).map(b -> toResponse(b, now)).toList();
        List<BookingResponse> past = all.stream().filter(b -> !b.getStatus().isActive()).limit(30)
                .map(b -> toResponse(b, now)).toList();
        return new BookingList(upcoming, past);
    }

    @Transactional(readOnly = true)
    public BookingResponse get(Long userId, Long id) {
        return toResponse(own(userId, id), availability.now());
    }

    public BookingResponse cancel(Long userId, Long id, CancelRequest req) {
        Booking b = own(userId, id);
        if (b.getStatus() != BookingStatus.CONFIRMED) {
            throw ApiException.conflict(b.getStatus() == BookingStatus.CHARGING
                    ? "You are already charging — use Finish charging instead"
                    : "This booking is already " + b.getStatus().name().toLowerCase(Locale.ROOT).replace('_', ' '));
        }
        LocalDateTime now = availability.now();
        b.setStatus(BookingStatus.CANCELLED);
        b.setCancelledAt(now);
        b.setCancelReason(req == null || req.reason() == null || req.reason().isBlank() ? null : req.reason().trim());
        b.setLateCancellation(now.isAfter(b.getStartAt().minusMinutes(BookingRules.FREE_CANCEL_BEFORE)));
        bookings.flush();
        notifications.notify(b.getUser(), NotificationType.BOOKING_CANCELLED, "Booking cancelled · " + b.getReference(),
                "Your booking was cancelled.\n\n" + summary(b)
                        + (b.isLateCancellation() ? "\n\nThis was a late cancellation (less than "
                        + BookingRules.FREE_CANCEL_BEFORE + " minutes before the slot)." : ""),
                b.getId());
        queue.dispatch(b.getStation());
        return toResponse(b, now);
    }

    public BookingResponse reschedule(Long userId, Long id, RescheduleRequest req) {
        Booking b = own(userId, id);
        LocalDateTime now = availability.now();
        if (b.getStatus() != BookingStatus.CONFIRMED || !now.isBefore(b.getStartAt())) {
            throw ApiException.conflict("Only upcoming bookings that haven't started can be rescheduled");
        }
        if (b.getRescheduleCount() >= BookingRules.MAX_RESCHEDULES) {
            throw new ApiException(HttpStatus.CONFLICT, "RESCHEDULE_LIMIT",
                    "A booking can be rescheduled at most " + BookingRules.MAX_RESCHEDULES
                            + " times — cancel it and book again");
        }
        Station s = b.getStation();
        Charger c = lockCharger(s, req.chargerId() != null ? req.chargerId() : b.getCharger().getId());
        LocalDateTime start = startOf(req.startAt(), now);
        String before = DAY_TIME.format(b.getStartAt()) + " on " + b.getCharger().getLabel();
        Plan plan = validateSlot(userId, b.getVehicle(), s, c,
                new Battery(b.getCurrentPercent(), b.getTargetPercent()), start, b.getId(), now);
        b.setCharger(c);
        apply(b, start, plan);
        b.setRescheduleCount(b.getRescheduleCount() + 1);
        b.setReminderSentAt(null);
        bookings.flush();
        notifications.notify(b.getUser(), NotificationType.BOOKING_RESCHEDULED, "Booking rescheduled · " + b.getReference(),
                "Your booking moved from " + before + " to:\n\n" + summary(b), b.getId());
        queue.dispatch(s);
        return toResponse(b, now);
    }

    /** Driver arrived and plugged in. */
    public BookingResponse checkIn(Long userId, Long id) {
        Booking b = own(userId, id);
        LocalDateTime now = availability.now();
        if (b.getStatus() != BookingStatus.CONFIRMED) {
            throw ApiException.conflict("Only confirmed bookings can be checked in");
        }
        LocalDateTime opens = b.getStartAt().minusMinutes(BookingRules.CHECK_IN_EARLY);
        if (now.isBefore(opens)) {
            throw new ApiException(HttpStatus.CONFLICT, "TOO_EARLY", "Check-in opens at " + TIME.format(opens));
        }
        Charger c = lockCharger(b.getStation(), b.getCharger().getId());
        ChargerTimeline t = availability.timelines(b.getStation(), now.minusHours(12), now.plusMinutes(1), b.getId(), userId)
                .get(c.getId());
        var busy = t.busyAt(now).filter(x -> x.kind() != ChargerTimeline.BusyKind.BOOKED);
        if (busy.isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "CHARGER_BUSY",
                    c.getLabel() + " is still in use by the previous driver. Your booking is kept — we'll alert you"
                            + " when it is free.");
        }
        b.setStatus(BookingStatus.CHARGING);
        b.setCheckedInAt(now);
        c.setStatus(ChargerStatus.OCCUPIED);
        return toResponse(b, now);
    }

    /** Driver finished and unplugged. */
    public BookingResponse finish(Long userId, Long id) {
        Booking b = own(userId, id);
        if (b.getStatus() != BookingStatus.CHARGING) {
            throw ApiException.conflict("This booking is not charging");
        }
        LocalDateTime now = availability.now();
        b.setOverstayMinutes(b.overstayAt(now));
        b.setStatus(BookingStatus.COMPLETED);
        b.setFinishedAt(now);
        b.getCharger().setStatus(ChargerStatus.AVAILABLE);
        bookings.flush();
        queue.dispatch(b.getStation());
        return toResponse(b, now);
    }

    // ------------------------------------------------------------------ helpers

    private void apply(Booking b, LocalDateTime start, Plan plan) {
        b.setStartAt(start);
        b.setEndAt(plan.end());
        b.setEnergyKwh(plan.energyKwh());
        b.setEstimatedCost(plan.cost());
    }

    /** A start a few minutes in the past ("book it now" from a phone whose clock is a bit off) becomes now. */
    private static LocalDateTime startOf(LocalDateTime requested, LocalDateTime now) {
        LocalDateTime start = requested.withSecond(0).withNano(0);
        return start.isBefore(now) && !start.isBefore(now.minusMinutes(5)) ? now : start;
    }

    private Station station(Long id) {
        return stations.findWithDetailsById(id).filter(Station::isVisibleToDrivers)
                .orElseThrow(() -> ApiException.notFound("Station not found"));
    }

    private Charger lockCharger(Station s, Long chargerId) {
        Charger c = chargers.lockById(chargerId).orElseThrow(() -> ApiException.notFound("Charger not found"));
        if (!c.getStation().getId().equals(s.getId())) {
            throw ApiException.notFound("Charger not found at this station");
        }
        return c;
    }

    private Booking own(Long userId, Long id) {
        return bookings.findWithDetailsById(id)
                .filter(b -> b.getUser().getId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
    }

    private static List<Charger> sorted(Station s) {
        return s.getChargers().stream().sorted(Comparator.comparing(Charger::getId)).toList();
    }

    private String newReference() {
        for (int i = 0; i < 20; i++) {
            StringBuilder sb = new StringBuilder("EV-");
            for (int j = 0; j < 6; j++) sb.append(REF_CHARS.charAt(RANDOM.nextInt(REF_CHARS.length())));
            if (!bookings.existsByReference(sb.toString())) return sb.toString();
        }
        throw new IllegalStateException("Could not create a booking reference");
    }

    static String summary(Booking b) {
        return "Reference: " + b.getReference()
                + "\nStation: " + b.getStation().getName() + ", " + b.getStation().getAddress()
                + "\nCharger: " + b.getCharger().getLabel() + " (" + b.getCharger().getConnectorType() + ", "
                + b.getCharger().getPowerKw().stripTrailingZeros().toPlainString() + " kW)"
                + "\nTime: " + DAY_TIME.format(b.getStartAt()) + "–" + TIME.format(b.getEndAt())
                + "\nVehicle: " + b.getVehicle().getMake() + " " + b.getVehicle().getModel()
                + " (" + b.getCurrentPercent() + "% → " + b.getTargetPercent() + "%)"
                + "\nEstimated cost: Rs " + String.format(Locale.ENGLISH, "%,d", b.getEstimatedCost().longValue());
    }

    static BookingResponse toResponse(Booking b, LocalDateTime now) {
        Station s = b.getStation();
        Charger c = b.getCharger();
        boolean confirmed = b.getStatus() == BookingStatus.CONFIRMED;
        boolean charging = b.getStatus() == BookingStatus.CHARGING;
        LocalDateTime opens = b.getStartAt().minusMinutes(BookingRules.CHECK_IN_EARLY);
        int overstay = charging ? b.overstayAt(now) : (b.getOverstayMinutes() == null ? 0 : b.getOverstayMinutes());
        return new BookingResponse(b.getId(), b.getReference(), b.getStatus(),
                s.getId(), s.getName(), s.getAddress() + ", " + s.getCity(), s.getLatitude(), s.getLongitude(),
                c.getId(), c.getLabel(), c.getConnectorType(), c.getPowerKw(), c.getPricingModel(), CostCalculator.priceLabel(c),
                b.getVehicle().getId(), b.getVehicle().getMake() + " " + b.getVehicle().getModel(),
                b.getStartAt(), b.getEndAt(), b.durationMinutes(),
                b.getCurrentPercent(), b.getTargetPercent(), b.getEnergyKwh(), b.getEstimatedCost(),
                b.getCreatedAt(), b.getCheckedInAt(), b.getFinishedAt(), b.getCancelledAt(), b.getCancelReason(),
                b.isLateCancellation(), b.getRescheduleCount(),
                Math.max(0, BookingRules.MAX_RESCHEDULES - b.getRescheduleCount()),
                confirmed && !now.isBefore(opens), charging, confirmed,
                confirmed && now.isBefore(b.getStartAt()) && b.getRescheduleCount() < BookingRules.MAX_RESCHEDULES,
                opens, b.getStartAt().plusMinutes(BookingRules.NO_SHOW_AFTER),
                b.getStartAt().minusMinutes(BookingRules.FREE_CANCEL_BEFORE),
                confirmed && now.isAfter(b.getStartAt().minusMinutes(BookingRules.FREE_CANCEL_BEFORE)),
                overstay, charging && now.isAfter(b.getEndAt()),
                canReview(b, now), b.getReviewStars());
    }

    public static boolean canReview(Booking b, LocalDateTime now) {
        return b.getStatus() == BookingStatus.COMPLETED && b.getReviewStars() == null && b.getFinishedAt() != null
                && now.isBefore(b.getFinishedAt().plusDays(BookingRules.REVIEW_WINDOW_DAYS));
    }
}
