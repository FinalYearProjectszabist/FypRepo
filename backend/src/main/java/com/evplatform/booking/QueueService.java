package com.evplatform.booking;

import com.evplatform.booking.SessionPlanner.Battery;
import com.evplatform.booking.dto.BookingDtos.JoinQueueRequest;
import com.evplatform.booking.dto.BookingDtos.MyQueue;
import com.evplatform.booking.dto.BookingDtos.QueueResponse;
import com.evplatform.common.ApiException;
import com.evplatform.compatibility.CompatibilityRules;
import com.evplatform.cost.CostCalculator;
import com.evplatform.notification.NotificationService;
import com.evplatform.notification.NotificationType;
import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.Station;
import com.evplatform.station.StationRepository;
import com.evplatform.station.StationService;
import com.evplatform.station.StationStatus;
import com.evplatform.user.User;
import com.evplatform.user.UserRepository;
import com.evplatform.vehicle.Vehicle;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Module 5 — Virtual Queue Position and Wait Time. First come, first served: when a charger that fits frees
 * up, the first waiting driver gets it offered for {@link BookingRules#QUEUE_CLAIM} minutes.
 */
@Service
@Transactional
public class QueueService {

    private static final EnumSet<QueueStatus> ACTIVE = EnumSet.of(QueueStatus.WAITING, QueueStatus.NOTIFIED);

    private final QueueRepository queue;
    private final StationRepository stations;
    private final UserRepository users;
    private final StationService stationService;
    private final AvailabilityService availability;
    private final NotificationService notifications;

    public QueueService(QueueRepository queue, StationRepository stations, UserRepository users,
                        StationService stationService, AvailabilityService availability,
                        NotificationService notifications) {
        this.queue = queue;
        this.stations = stations;
        this.users = users;
        this.stationService = stationService;
        this.availability = availability;
        this.notifications = notifications;
    }

    public QueueResponse join(Long userId, JoinQueueRequest req) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        Vehicle v = stationService.vehicleOf(userId, req.vehicleId());
        Station s = stations.findWithDetailsById(req.stationId())
                .filter(Station::isVisibleToDrivers)
                .orElseThrow(() -> ApiException.notFound("Station not found"));
        queue.findFirstByUserIdAndStatusIn(userId, ACTIVE).ifPresent(e -> {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_QUEUED",
                    "You are already in the queue at " + e.getStation().getName() + " — leave it first");
        });
        if (s.getStatus() != StationStatus.OPERATIONAL) {
            throw new ApiException(HttpStatus.CONFLICT, "STATION_UNAVAILABLE", "This station is not taking drivers right now");
        }
        List<Charger> fits = fitting(v, s);
        if (fits.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INCOMPATIBLE",
                    "No working charger at this station fits your " + v.getMake() + " " + v.getModel());
        }
        Battery battery = SessionPlanner.battery(v, req.currentPercent(), req.targetPercent());
        int session = sessionMinutes(v, s, fits, battery);

        LocalDateTime now = availability.now();
        Map<Long, ChargerTimeline> timelines = availability.timelines(s, now.minusHours(12), now.plusDays(1), null, userId);
        boolean nobodyWaiting = queue.findByStationIdAndStatusInOrderByJoinedAtAscIdAsc(s.getId(), ACTIVE).isEmpty();
        for (Charger c : fits) {
            if (nobodyWaiting && timelines.get(c.getId()).isFree(now, now.plusMinutes(Math.min(session, 60)))) {
                throw new ApiException(HttpStatus.CONFLICT, "CHARGER_FREE",
                        c.getLabel() + " is free right now — book it directly instead of queueing");
            }
        }

        QueueEntry e = new QueueEntry();
        e.setUser(user);
        e.setVehicle(v);
        e.setStation(s);
        e.setJoinedAt(now);
        e.setCurrentPercent(battery.current());
        e.setTargetPercent(battery.target());
        e.setSessionMinutes(session);
        queue.save(e);
        return toResponse(e, now);
    }

    @Transactional(readOnly = true)
    public MyQueue mine(Long userId) {
        return new MyQueue(queue.findFirstByUserIdAndStatusIn(userId, ACTIVE)
                .map(e -> toResponse(e, availability.now())).orElse(null));
    }

    public void leave(Long userId, Long id) {
        QueueEntry e = queue.findById(id).filter(x -> x.getUser().getId().equals(userId) && x.getStatus().isActive())
                .orElseThrow(() -> ApiException.notFound("Queue entry not found"));
        boolean hadOffer = e.getStatus() == QueueStatus.NOTIFIED;
        e.setStatus(QueueStatus.LEFT);
        e.setClosedAt(availability.now());
        queue.flush();
        if (hadOffer) {
            dispatch(e.getStation());
        }
    }

    /** Called after a booking is created: the driver's queue entry at that station is done. */
    public void markBooked(Long userId, Long stationId) {
        queue.findFirstByUserIdAndStatusIn(userId, ACTIVE)
                .filter(e -> e.getStation().getId().equals(stationId))
                .ifPresent(e -> {
                    e.setStatus(QueueStatus.BOOKED);
                    e.setClosedAt(availability.now());
                });
    }

    /** A charger may have freed up: offer free chargers to waiting drivers, first come first served. */
    public void dispatch(Station station) {
        Station s = stations.findWithDetailsById(station.getId()).orElseThrow();
        if (s.getStatus() != StationStatus.OPERATIONAL) return;
        List<QueueEntry> waiting = queue.findByStationIdAndStatusInOrderByJoinedAtAscIdAsc(s.getId(),
                EnumSet.of(QueueStatus.WAITING));
        if (waiting.isEmpty()) return;
        LocalDateTime now = availability.now();
        Map<Long, ChargerTimeline> timelines = availability.timelines(s, now.minusHours(12), now.plusDays(1), null, null);
        Set<Long> offered = new LinkedHashSet<>();
        for (QueueEntry e : waiting) {
            for (Charger c : fitting(e.getVehicle(), s)) {
                if (offered.contains(c.getId())) continue;
                if (!timelines.get(c.getId()).isFree(now, now.plusMinutes(Math.min(e.getSessionMinutes(), 60)))) continue;
                offered.add(c.getId());
                e.setStatus(QueueStatus.NOTIFIED);
                e.setOfferedCharger(c);
                e.setNotifiedAt(now);
                e.setClaimDeadline(now.plusMinutes(BookingRules.QUEUE_CLAIM));
                notifications.notify(e.getUser(), NotificationType.QUEUE_TURN, "It's your turn at " + s.getName(),
                        c.getLabel() + " (" + c.getConnectorType() + ") is free now. Book it within "
                                + BookingRules.QUEUE_CLAIM + " minutes (until " + BookingService.TIME.format(e.getClaimDeadline())
                                + ") or it goes to the next driver in line.", null);
                break;
            }
        }
    }

    /** Scheduler: expire offers nobody claimed and hand the charger to the next driver. */
    public void expireAndDispatch() {
        LocalDateTime now = availability.now();
        Map<Long, Station> touched = new HashMap<>();
        for (QueueEntry e : queue.findByStatusAndClaimDeadlineBefore(QueueStatus.NOTIFIED, now)) {
            e.setStatus(QueueStatus.EXPIRED);
            e.setClosedAt(now);
            touched.put(e.getStation().getId(), e.getStation());
            notifications.notify(e.getUser(), NotificationType.QUEUE_EXPIRED, "Queue turn missed at " + e.getStation().getName(),
                    "You didn't book " + e.getOfferedCharger().getLabel() + " in time, so it went to the next driver."
                            + " Join the queue again if you still need to charge.", null);
        }
        queue.flush();
        for (QueueEntry e : queue.findByStatus(QueueStatus.WAITING)) {
            touched.putIfAbsent(e.getStation().getId(), e.getStation());
        }
        touched.values().forEach(this::dispatch);
    }

    // ------------------------------------------------------------------ position & wait

    QueueResponse toResponse(QueueEntry e, LocalDateTime now) {
        Station s = stations.findWithDetailsById(e.getStation().getId()).orElseThrow();
        List<QueueEntry> line = queue.findByStationIdAndStatusInOrderByJoinedAtAscIdAsc(s.getId(), ACTIVE);
        int index = 0;
        while (index < line.size() && !line.get(index).getId().equals(e.getId())) index++;
        List<QueueEntry> ahead = line.subList(0, Math.min(index, line.size()));

        int wait;
        if (e.getStatus() == QueueStatus.NOTIFIED) {
            wait = 0;
        } else {
            wait = estimateWait(e, s, ahead, now);
        }
        Charger offer = e.getOfferedCharger();
        return new QueueResponse(e.getId(), e.getStatus(), s.getId(), s.getName(), e.getVehicle().getId(),
                e.getVehicle().getMake() + " " + e.getVehicle().getModel(), e.getJoinedAt(),
                ahead.size() + 1, ahead.size(), line.size(), wait, now.plusMinutes(wait), e.getSessionMinutes(),
                e.getCurrentPercent(), e.getTargetPercent(),
                offer == null ? null : offer.getId(), offer == null ? null : offer.getLabel(), e.getClaimDeadline());
    }

    /**
     * Each charger that fits this car becomes free at its next free gap; every driver ahead takes the earliest one
     * for their own session length. This driver's wait = when the earliest charger is free after that.
     */
    private int estimateWait(QueueEntry e, Station s, List<QueueEntry> ahead, LocalDateTime now) {
        Map<Long, ChargerTimeline> timelines = availability.timelines(s, now.minusHours(12), now.plusDays(2), null, e.getUser().getId());
        List<ChargerTimeline> mine = fitting(e.getVehicle(), s).stream().map(c -> timelines.get(c.getId())).toList();
        if (mine.isEmpty()) return 0;
        List<LocalDateTime> freeAt = new ArrayList<>();
        for (ChargerTimeline t : mine) freeAt.add(t.nextGap(now, BookingRules.MIN_FREE_WINDOW));
        for (QueueEntry a : ahead) {
            int i = 0;
            for (int j = 1; j < freeAt.size(); j++) if (freeAt.get(j).isBefore(freeAt.get(i))) i = j;
            LocalDateTime startA = a.getStatus() == QueueStatus.NOTIFIED ? now : freeAt.get(i);
            freeAt.set(i, mine.get(i).nextGap(startA.plusMinutes(a.getSessionMinutes()), BookingRules.MIN_FREE_WINDOW));
        }
        LocalDateTime first = freeAt.stream().min(Comparator.naturalOrder()).orElse(now);
        return (int) Math.max(0, Duration.between(now, first).toMinutes());
    }

    private static List<Charger> fitting(Vehicle v, Station s) {
        return s.getChargers().stream()
                .filter(c -> c.getStatus() != ChargerStatus.OUT_OF_SERVICE)
                .filter(c -> CompatibilityRules.match(v, c).compatible())
                .sorted(Comparator.comparing(Charger::getId))
                .toList();
    }

    /** Session on the fastest charger that fits (what the driver will most likely get). */
    private static int sessionMinutes(Vehicle v, Station s, List<Charger> fits, Battery b) {
        return fits.stream()
                .mapToInt(c -> CostCalculator.estimate(v, c, s, b.current(), b.target(), LocalTime.NOON).minutes())
                .map(BookingRules::roundUp)
                .min().orElse(60);
    }
}
