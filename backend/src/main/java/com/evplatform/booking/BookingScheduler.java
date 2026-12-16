package com.evplatform.booking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Runs the booking checks every minute. Off in tests (they call BookingJobs directly). */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "app.booking.scheduler-enabled", havingValue = "true", matchIfMissing = true)
public class BookingScheduler {

    private static final Logger log = LoggerFactory.getLogger(BookingScheduler.class);

    private final BookingJobs jobs;

    public BookingScheduler(BookingJobs jobs) {
        this.jobs = jobs;
    }

    @Scheduled(initialDelay = 20_000, fixedDelay = 60_000)
    public void tick() {
        try {
            jobs.runAll();
        } catch (Exception e) {
            log.error("Booking jobs failed", e);
        }
    }
}
