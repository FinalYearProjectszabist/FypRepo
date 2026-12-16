package com.evplatform.booking;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    String GRAPH_STATION = "station";
    String GRAPH_CHARGER = "charger";

    /**
     * Bookings that keep a station's chargers busy inside [from, to): confirmed slots overlapping the window
     * plus every session still charging (it may be overstaying past its end).
     */
    @EntityGraph(attributePaths = {"charger", "user"})
    @Query("select b from Booking b where b.station.id = :stationId and (b.status = com.evplatform.booking.BookingStatus.CHARGING"
            + " or (b.status = com.evplatform.booking.BookingStatus.CONFIRMED and b.startAt < :to and b.endAt > :from))")
    List<Booking> findBusy(Long stationId, LocalDateTime from, LocalDateTime to);

    @EntityGraph(attributePaths = {"station", "charger", "vehicle"})
    List<Booking> findByUserIdOrderByStartAtDesc(Long userId);

    @EntityGraph(attributePaths = {"station", "charger", "vehicle", "user"})
    Optional<Booking> findWithDetailsById(Long id);

    @Query("select count(b) > 0 from Booking b where b.user.id = :userId and b.id <> :excludeId"
            + " and b.status in :statuses and b.startAt < :to and b.endAt > :from")
    boolean userHasOverlap(Long userId, long excludeId, Collection<BookingStatus> statuses,
                           LocalDateTime from, LocalDateTime to);

    long countByUserIdAndStatusAndStartAtAfter(Long userId, BookingStatus status, LocalDateTime after);

    boolean existsByReference(String reference);

    // ---------- Module 6 — host views ----------

    List<Booking> findByStationOwnerId(Long ownerId);

    @EntityGraph(attributePaths = {"user", "charger"})
    List<Booking> findByStationIdAndStartAtLessThanAndEndAtGreaterThanOrderByStartAtAsc(Long stationId,
            LocalDateTime to, LocalDateTime from);

    List<Booking> findByStationIdAndStatusInAndEndAtGreaterThan(Long stationId, Collection<BookingStatus> statuses,
            LocalDateTime after);

    boolean existsByChargerId(Long chargerId);

    // ---- scheduler ----
    @EntityGraph(attributePaths = {"station", "charger", "vehicle", "user"})
    List<Booking> findByStatusAndReminderSentAtIsNullAndStartAtBetween(BookingStatus status, LocalDateTime from,
                                                                       LocalDateTime to);

    @EntityGraph(attributePaths = {"station", "charger", "vehicle", "user"})
    List<Booking> findByStatusAndStartAtBefore(BookingStatus status, LocalDateTime before);

    @EntityGraph(attributePaths = {"station", "charger", "vehicle", "user"})
    List<Booking> findByStatusAndEndAtLessThanEqual(BookingStatus status, LocalDateTime time);

    /** Next confirmed booking on a charger (to warn that driver about an overstay). */
    @EntityGraph(attributePaths = {"user"})
    Optional<Booking> findFirstByChargerIdAndStatusAndStartAtGreaterThanEqualOrderByStartAtAsc(
            Long chargerId, BookingStatus status, LocalDateTime from);
}
