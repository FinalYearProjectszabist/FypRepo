package com.evplatform.booking;

import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** When one charger is busy (bookings, live session, walk-in, queue hold). Pure logic, no database. */
public final class ChargerTimeline {

    public enum BusyKind { BOOKED, CHARGING, OVERSTAY, WALK_IN, QUEUE_HOLD }

    public record Busy(LocalDateTime start, LocalDateTime end, BusyKind kind, Long bookingId, Long userId) {
        boolean overlaps(LocalDateTime from, LocalDateTime to) {
            return start.isBefore(to) && from.isBefore(end);
        }

        boolean covers(LocalDateTime t) {
            return !t.isBefore(start) && t.isBefore(end);
        }
    }

    private final Charger charger;
    private final List<Busy> busy = new ArrayList<>();

    public ChargerTimeline(Charger charger) {
        this.charger = charger;
    }

    public Charger charger() {
        return charger;
    }

    public boolean outOfService() {
        return charger.getStatus() == ChargerStatus.OUT_OF_SERVICE;
    }

    public void add(Busy b) {
        busy.add(b);
        busy.sort(Comparator.comparing(Busy::start));
    }

    public List<Busy> busy() {
        return List.copyOf(busy);
    }

    /** Free for the whole window [from, to)? */
    public boolean isFree(LocalDateTime from, LocalDateTime to) {
        return !outOfService() && busy.stream().noneMatch(b -> b.overlaps(from, to));
    }

    public Optional<Busy> firstClash(LocalDateTime from, LocalDateTime to) {
        return busy.stream().filter(b -> b.overlaps(from, to)).findFirst();
    }

    /** What keeps it busy at time t, if anything. */
    public Optional<Busy> busyAt(LocalDateTime t) {
        return busy.stream().filter(b -> b.covers(t)).max(Comparator.comparing(Busy::end));
    }

    /** End of the busy stretch that covers t (back-to-back bookings are joined). */
    public LocalDateTime busyUntil(LocalDateTime t) {
        LocalDateTime until = t;
        boolean moved = true;
        while (moved) {
            moved = false;
            for (Busy b : busy) {
                if (!until.isBefore(b.start()) && until.isBefore(b.end())) {
                    until = b.end();
                    moved = true;
                }
            }
        }
        return until;
    }

    /** Start of the next busy period after t, or empty if none. */
    public Optional<LocalDateTime> nextBusyAfter(LocalDateTime t) {
        return busy.stream().map(Busy::start).filter(s -> !s.isBefore(t)).min(Comparator.naturalOrder());
    }

    /** Earliest time ≥ from with a free gap of at least `minutes`. */
    public LocalDateTime nextGap(LocalDateTime from, int minutes) {
        LocalDateTime t = busyUntil(from);
        for (int guard = 0; guard < 500; guard++) {
            LocalDateTime end = t.plusMinutes(minutes);
            Optional<Busy> clash = firstClash(t, end);
            if (clash.isEmpty()) {
                return t;
            }
            t = busyUntil(clash.get().start());
        }
        return t;
    }
}
