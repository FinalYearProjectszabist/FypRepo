package com.evplatform.station;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ChargerRepository extends JpaRepository<Charger, Long> {

    /** Row lock so two drivers can't book the same slot at the same moment (Module 5). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Charger c where c.id = :id")
    Optional<Charger> lockById(Long id);
}
