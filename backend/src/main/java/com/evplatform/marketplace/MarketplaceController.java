package com.evplatform.marketplace;

import com.evplatform.marketplace.dto.MarketplaceDtos.HostProfileResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.RejectRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewSummary;
import com.evplatform.security.AuthUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Module 6 — driver ratings, public review list and admin verification. */
@RestController
public class MarketplaceController {

    private final ReviewService reviews;
    private final HostService hosts;

    public MarketplaceController(ReviewService reviews, HostService hosts) {
        this.reviews = reviews;
        this.hosts = hosts;
    }

    /** Driver rates a completed booking (DRIVER via /api/bookings/**). */
    @PostMapping("/api/bookings/{id}/review")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse review(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                 @Valid @RequestBody ReviewRequest req) {
        return reviews.create(me.id(), id, req);
    }

    @GetMapping("/api/stations/{id}/reviews")
    public ReviewSummary stationReviews(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return reviews.forStation(id, me.id());
    }

    // ---------- Verification (ADMIN via /api/admin/**) ----------

    @GetMapping("/api/admin/hosts")
    public List<HostProfileResponse> hosts(@RequestParam(required = false) VerificationStatus status) {
        return hosts.list(status);
    }

    @PostMapping("/api/admin/hosts/{id}/verify")
    public HostProfileResponse verify(@PathVariable Long id) {
        return hosts.verify(id);
    }

    @PostMapping("/api/admin/hosts/{id}/reject")
    public HostProfileResponse reject(@PathVariable Long id, @Valid @RequestBody RejectRequest req) {
        return hosts.reject(id, req.note());
    }
}
