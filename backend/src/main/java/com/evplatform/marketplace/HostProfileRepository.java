package com.evplatform.marketplace;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HostProfileRepository extends JpaRepository<HostProfile, Long> {

    Optional<HostProfile> findByUserId(Long userId);

    @EntityGraph(attributePaths = "user")
    List<HostProfile> findByStatusOrderBySubmittedAtAsc(VerificationStatus status);

    @EntityGraph(attributePaths = "user")
    List<HostProfile> findAllByOrderBySubmittedAtDesc();
}
