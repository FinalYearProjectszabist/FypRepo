package com.evplatform.marketplace;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    boolean existsByBookingId(Long bookingId);

    @EntityGraph(attributePaths = "user")
    List<Review> findByStationIdOrderByCreatedAtDesc(Long stationId, Pageable page);

    @Query("select r.stars, count(r) from Review r where r.station.id = :stationId group by r.stars")
    List<Object[]> starCounts(Long stationId);

    @EntityGraph(attributePaths = {"user", "station"})
    List<Review> findByStationOwnerIdOrderByCreatedAtDesc(Long ownerId);
}
