package com.evplatform.booking;

import com.evplatform.booking.ChargerTimeline.Busy;
import com.evplatform.booking.ChargerTimeline.BusyKind;
import com.evplatform.booking.dto.BookingDtos.ChargerLive;
import com.evplatform.booking.dto.BookingDtos.LiveState;
import com.evplatform.booking.dto.BookingDtos.StationAvailability;
import com.evplatform.common.ApiException;
import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.Station;
import com.evplatform.station.StationRepository;
import com.evplatform.station.StationStatus;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Module 5 — Real Time Availability Check: who is using / has booked each charger, now and later. */
@Service
public class AvailabilityService {

    private final BookingRepository bookings;
    private final QueueRepository queue;
    private final StationRepository stations;
    private final Clock clock;

    public AvailabilityService(BookingRepository bookings, QueueRepository queue, StationRepository stations,
                               Clock clock) {
        this.bookings = bookings;
        this.queue = queue;
        this.stations = stations;
        this.clock = clock;
    }

    public LocalDateTime now() {
        return LocalDateTime.now(clock).truncatedTo(ChronoUnit.MINUTES);
    }

    /**
     * Busy periods of every charger at the station between from and to.
     *
     * @param excludeBookingId booking being rescheduled (ignored), or null
     * @param holderUserId     queue holds of this user are ignored (they may book their offered charger)
     */
    @Transactional(readOnly = true)
    public Map<Long, ChargerTimeline> timelines(Station s, LocalDateTime from, LocalDateTime to,
                                                Long excludeBookingId, Long holderUserId) {
        LocalDateTime now = now();
        Map<Long, ChargerTimeline> map = new LinkedHashMap<>();
        s.getChargers().forEach(c -> map.put(c.getId(), new ChargerTimeline(c)));

        for (Booking b : bookings.findBusy(s.getId(), from, to)) {
            if (b.getId().equals(excludeBookingId)) continue;
            ChargerTimeline t = map.get(b.getCharger().getId());
            if (t == null) continue;
            if (b.getStatus() == BookingStatus.CHARGING) {
                // Still plugged in: busy at least until the slot ends; when overstaying, assume a few more minutes.
                boolean over = now.isAfter(b.getEndAt());
                LocalDateTime end = over ? now.plusMinutes(BookingRules.OVERSTAY_GRACE) : b.getEndAt();
                t.add(new Busy(b.getStartAt().isBefore(now) ? b.getStartAt() : now, end,
                        over ? BusyKind.OVERSTAY : BusyKind.CHARGING, b.getId(), b.getUser().getId()));
            } else {
                t.add(new Busy(b.getStartAt(), b.getEndAt(), BusyKind.BOOKED, b.getId(), b.getUser().getId()));
            }
        }

        // Charger marked in use by the station without any session from us = walk-in customer.
        for (ChargerTimeline t : map.values()) {
            boolean hasSession = t.busy().stream().anyMatch(b -> b.kind() == BusyKind.CHARGING || b.kind() == BusyKind.OVERSTAY);
            if (t.charger().getStatus() == ChargerStatus.OCCUPIED && !hasSession) {
                t.add(new Busy(now, now.plusMinutes(BookingRules.WALK_IN_BUSY), BusyKind.WALK_IN, null, null));
            }
        }

        // Charger offered to the next driver in the virtual queue is held until their claim deadline.
        for (QueueEntry q : queue.findByStationIdAndStatusInOrderByJoinedAtAscIdAsc(s.getId(), EnumSet.of(QueueStatus.NOTIFIED))) {
            if (q.getOfferedCharger() == null || q.getUser().getId().equals(holderUserId)) continue;
            ChargerTimeline t = map.get(q.getOfferedCharger().getId());
            if (t != null && q.getClaimDeadline().isAfter(now)) {
                t.add(new Busy(now, q.getClaimDeadline(), BusyKind.QUEUE_HOLD, null, q.getUser().getId()));
            }
        }
        return map;
    }

    /** Live state of every charger, for polling from the app. */
    @Transactional(readOnly = true)
    public StationAvailability station(Long stationId) {
        Station s = stations.findWithDetailsById(stationId)
                .orElseThrow(() -> ApiException.notFound("Station not found"));
        LocalDateTime now = now();
        Map<Long, ChargerTimeline> map = timelines(s, now.minusHours(12), now.plusDays(1), null, null);
        boolean open = s.getStatus() == StationStatus.OPERATIONAL;

        List<ChargerLive> chargers = map.values().stream().map(t -> live(t, now, open)).toList();
        int waiting = queue.findByStationIdAndStatusInOrderByJoinedAtAscIdAsc(s.getId(),
                EnumSet.of(QueueStatus.WAITING, QueueStatus.NOTIFIED)).size();
        return new StationAvailability(s.getId(), s.getStatus(), now,
                (int) chargers.stream().filter(c -> c.state() == LiveState.FREE).count(),
                chargers.size(), waiting, chargers);
    }

    static ChargerLive live(ChargerTimeline t, LocalDateTime now, boolean stationOpen) {
        Charger c = t.charger();
        LiveState state;
        LocalDateTime busyUntil = null;
        Integer freeFor = null;
        if (!stationOpen || t.outOfService()) {
            state = LiveState.OUT_OF_SERVICE;
        } else {
            var b = t.busyAt(now);
            if (b.isPresent()) {
                state = switch (b.get().kind()) {
                    case OVERSTAY -> LiveState.OVERSTAY;
                    case BOOKED -> LiveState.RESERVED;
                    case QUEUE_HOLD -> LiveState.HELD_FOR_QUEUE;
                    default -> LiveState.IN_USE;
                };
                busyUntil = t.busyUntil(now);
            } else {
                var next = t.nextBusyAfter(now);
                freeFor = next.map(n -> (int) Duration.between(now, n).toMinutes()).orElse(null);
                state = freeFor != null && freeFor < BookingRules.MIN_FREE_WINDOW ? LiveState.RESERVED_SOON : LiveState.FREE;
            }
        }
        LocalDateTime nextBooking = t.busy().stream()
                .filter(x -> x.kind() == BusyKind.BOOKED && x.start().isAfter(now))
                .map(Busy::start).findFirst().orElse(null);
        return new ChargerLive(c.getId(), c.getLabel(), c.getConnectorType(), c.getPowerKw(), state, busyUntil,
                freeFor, nextBooking);
    }
}
