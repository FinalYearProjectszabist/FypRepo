package com.evplatform.marketplace;

import com.evplatform.booking.Booking;
import com.evplatform.booking.BookingRepository;
import com.evplatform.booking.BookingService;
import com.evplatform.booking.BookingStatus;
import com.evplatform.common.ApiException;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewSummary;
import com.evplatform.notification.NotificationService;
import com.evplatform.notification.NotificationType;
import com.evplatform.station.Station;
import com.evplatform.station.StationRepository;
import com.evplatform.user.User;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Module 6 — Rating System. Drivers rate a station after a completed booking; hosts can reply. */
@Service
public class ReviewService {

    static final int LATEST = 20;

    private final ReviewRepository reviews;
    private final BookingRepository bookings;
    private final StationRepository stations;
    private final HostProfileRepository hosts;
    private final NotificationService notifications;
    private final Clock clock;

    public ReviewService(ReviewRepository reviews, BookingRepository bookings, StationRepository stations,
                         HostProfileRepository hosts, NotificationService notifications, Clock clock) {
        this.reviews = reviews;
        this.bookings = bookings;
        this.stations = stations;
        this.hosts = hosts;
        this.notifications = notifications;
        this.clock = clock;
    }

    @Transactional
    public ReviewResponse create(Long userId, Long bookingId, ReviewRequest req) {
        Booking b = bookings.findWithDetailsById(bookingId)
                .filter(x -> x.getUser().getId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
        LocalDateTime now = LocalDateTime.now(clock);
        if (b.getReviewStars() != null || reviews.existsByBookingId(bookingId)) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REVIEWED", "You already rated this session");
        }
        if (b.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOT_COMPLETED", "You can rate a station after charging there");
        }
        if (!BookingService.canReview(b, now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REVIEW_WINDOW_CLOSED",
                    "Ratings are open for 14 days after a session");
        }
        Station s = b.getStation();
        String comment = req.comment() == null || req.comment().isBlank() ? null : req.comment().trim();
        Review r = reviews.save(new Review(s, b, b.getUser(), req.stars(), comment, now));
        b.setReviewStars(req.stars());

        // Running average keeps the platform's earlier ratings in the figure.
        int count = s.getReviewCount();
        BigDecimal total = s.getRating().multiply(BigDecimal.valueOf(count)).add(BigDecimal.valueOf(req.stars()));
        s.setReviewCount(count + 1);
        s.setRating(total.divide(BigDecimal.valueOf(count + 1), 1, RoundingMode.HALF_UP));

        if (s.getOwner() != null) {
            notifications.notify(s.getOwner(), NotificationType.NEW_REVIEW,
                    "New " + req.stars() + "★ rating · " + s.getName(),
                    authorName(b.getUser()) + " rated " + s.getName() + " " + req.stars() + "/5"
                            + (comment == null ? "." : ":\n\n\"" + comment + "\"")
                            + "\n\nYou can reply from My Chargers → Reviews.", b.getId());
        }
        return toResponse(r);
    }

    @Transactional(readOnly = true)
    public ReviewSummary forStation(Long stationId, Long viewerId) {
        Station s = stations.findById(stationId)
                .filter(st -> st.isVisibleToDrivers() || (st.getOwner() != null && st.getOwner().getId().equals(viewerId)))
                .orElseThrow(() -> ApiException.notFound("Station not found"));
        List<Long> dist = new ArrayList<>(Collections.nCopies(5, 0L));
        for (Object[] row : reviews.starCounts(stationId)) {
            int stars = ((Number) row[0]).intValue();
            if (stars >= 1 && stars <= 5) {
                dist.set(stars - 1, ((Number) row[1]).longValue());
            }
        }
        List<ReviewResponse> latest = reviews.findByStationIdOrderByCreatedAtDesc(stationId, PageRequest.of(0, LATEST))
                .stream().map(this::toResponse).toList();
        String hostName = s.getOwner() == null ? null
                : hosts.findByUserId(s.getOwner().getId()).map(HostProfile::getDisplayName).orElse(null);
        return new ReviewSummary(s.getRating(), s.getReviewCount(), dist, latest, hostName);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> forHost(Long ownerId) {
        return reviews.findByStationOwnerIdOrderByCreatedAtDesc(ownerId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public ReviewResponse reply(Long ownerId, Long reviewId, String text) {
        Review r = reviews.findById(reviewId)
                .filter(x -> x.getStation().getOwner() != null && x.getStation().getOwner().getId().equals(ownerId))
                .orElseThrow(() -> ApiException.notFound("Review not found"));
        r.reply(text.trim(), LocalDateTime.now(clock));
        return toResponse(r);
    }

    private ReviewResponse toResponse(Review r) {
        return new ReviewResponse(r.getId(), r.getStation().getId(), r.getStation().getName(), r.getStars(),
                r.getComment(), authorName(r.getUser()), r.getCreatedAt(), r.getOwnerReply(), r.getRepliedAt());
    }

    /** "Ali K." — first name and last initial only. */
    static String authorName(User u) {
        String n = u.getFullName() == null ? "Driver" : u.getFullName().trim();
        String[] parts = n.split("\\s+");
        return parts.length == 1 ? parts[0] : parts[0] + " " + parts[parts.length - 1].charAt(0) + ".";
    }
}
