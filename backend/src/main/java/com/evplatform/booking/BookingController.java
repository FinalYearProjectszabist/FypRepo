package com.evplatform.booking;

import com.evplatform.booking.dto.BookingDtos.BookingList;
import com.evplatform.booking.dto.BookingDtos.BookingResponse;
import com.evplatform.booking.dto.BookingDtos.CancelRequest;
import com.evplatform.booking.dto.BookingDtos.CreateBookingRequest;
import com.evplatform.booking.dto.BookingDtos.JoinQueueRequest;
import com.evplatform.booking.dto.BookingDtos.MyQueue;
import com.evplatform.booking.dto.BookingDtos.QueueResponse;
import com.evplatform.booking.dto.BookingDtos.RescheduleRequest;
import com.evplatform.booking.dto.BookingDtos.SlotsQuery;
import com.evplatform.booking.dto.BookingDtos.SlotsResponse;
import com.evplatform.booking.dto.BookingDtos.StationAvailability;
import com.evplatform.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Module 5 — Booking and Queue. */
@RestController
public class BookingController {

    private final BookingService bookings;
    private final QueueService queue;
    private final AvailabilityService availability;

    public BookingController(BookingService bookings, QueueService queue, AvailabilityService availability) {
        this.bookings = bookings;
        this.queue = queue;
        this.availability = availability;
    }

    /** Real Time Availability Check (any signed-in user; the app polls it). */
    @GetMapping("/api/availability/stations/{stationId}")
    public StationAvailability availability(@PathVariable Long stationId) {
        return availability.station(stationId);
    }

    @GetMapping("/api/bookings/slots")
    public SlotsResponse slots(@AuthenticationPrincipal AuthUser me, @Valid SlotsQuery q) {
        return bookings.slots(me.id(), q);
    }

    @PostMapping("/api/bookings")
    public ResponseEntity<BookingResponse> create(@AuthenticationPrincipal AuthUser me,
                                                  @Valid @RequestBody CreateBookingRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookings.create(me.id(), req));
    }

    @GetMapping("/api/bookings")
    public BookingList list(@AuthenticationPrincipal AuthUser me) {
        return bookings.list(me.id());
    }

    @GetMapping("/api/bookings/{id}")
    public BookingResponse get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return bookings.get(me.id(), id);
    }

    @PostMapping("/api/bookings/{id}/cancel")
    public BookingResponse cancel(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                  @Valid @RequestBody(required = false) CancelRequest req) {
        return bookings.cancel(me.id(), id, req);
    }

    @PutMapping("/api/bookings/{id}/reschedule")
    public BookingResponse reschedule(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                      @Valid @RequestBody RescheduleRequest req) {
        return bookings.reschedule(me.id(), id, req);
    }

    @PostMapping("/api/bookings/{id}/check-in")
    public BookingResponse checkIn(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return bookings.checkIn(me.id(), id);
    }

    @PostMapping("/api/bookings/{id}/finish")
    public BookingResponse finish(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return bookings.finish(me.id(), id);
    }

    @PostMapping("/api/queue")
    public ResponseEntity<QueueResponse> join(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody JoinQueueRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(queue.join(me.id(), req));
    }

    @GetMapping("/api/queue/me")
    public MyQueue myQueue(@AuthenticationPrincipal AuthUser me) {
        return queue.mine(me.id());
    }

    @DeleteMapping("/api/queue/{id}")
    public ResponseEntity<Void> leave(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        queue.leave(me.id(), id);
        return ResponseEntity.noContent().build();
    }
}
