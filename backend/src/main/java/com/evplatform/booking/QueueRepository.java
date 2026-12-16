package com.evplatform.booking;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QueueRepository extends JpaRepository<QueueEntry, Long> {

    @EntityGraph(attributePaths = {"vehicle", "user", "offeredCharger"})
    List<QueueEntry> findByStationIdAndStatusInOrderByJoinedAtAscIdAsc(Long stationId, Collection<QueueStatus> statuses);

    @EntityGraph(attributePaths = {"station", "vehicle", "offeredCharger"})
    Optional<QueueEntry> findFirstByUserIdAndStatusIn(Long userId, Collection<QueueStatus> statuses);

    @EntityGraph(attributePaths = {"station", "user", "offeredCharger"})
    List<QueueEntry> findByStatusAndClaimDeadlineBefore(QueueStatus status, LocalDateTime time);

    @EntityGraph(attributePaths = {"station"})
    List<QueueEntry> findByStatus(QueueStatus status);

    boolean existsByOfferedChargerId(Long chargerId);
}
