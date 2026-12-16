package com.evplatform.marketplace;

import com.evplatform.marketplace.dto.MarketplaceDtos.BlockDateRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.CalendarResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.HostProfileRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.HostProfileState;
import com.evplatform.marketplace.dto.MarketplaceDtos.HoursRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.HoursResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListedRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListingList;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListingRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListingResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReplyRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ReviewResponse;
import com.evplatform.security.AuthUser;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Module 6 — Charger Marketplace, host side (STATION_OWNER only). */
@RestController
@RequestMapping("/api/host")
public class HostController {

    private final HostService hosts;
    private final ListingService listings;
    private final ReviewService reviews;

    public HostController(HostService hosts, ListingService listings, ReviewService reviews) {
        this.hosts = hosts;
        this.listings = listings;
        this.reviews = reviews;
    }

    // Business Partner Registration
    @GetMapping("/profile")
    public HostProfileState profile(@AuthenticationPrincipal AuthUser me) {
        return hosts.mine(me.id());
    }

    @PutMapping("/profile")
    public HostProfileState saveProfile(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody HostProfileRequest req) {
        return hosts.save(me.id(), req);
    }

    // Home Owner Charger Listing + Pricing Set
    @GetMapping("/listings")
    public ListingList listings(@AuthenticationPrincipal AuthUser me) {
        return listings.list(me.id());
    }

    @PostMapping("/listings")
    @ResponseStatus(HttpStatus.CREATED)
    public ListingResponse create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ListingRequest req) {
        return listings.create(me.id(), req);
    }

    @GetMapping("/listings/{id}")
    public ListingResponse get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return listings.get(me.id(), id);
    }

    @PutMapping("/listings/{id}")
    public ListingResponse update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                  @Valid @RequestBody ListingRequest req) {
        return listings.update(me.id(), id, req);
    }

    @PatchMapping("/listings/{id}/listed")
    public ListingResponse setListed(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                     @Valid @RequestBody ListedRequest req) {
        return listings.setListed(me.id(), id, req.listed());
    }

    @DeleteMapping("/listings/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        listings.delete(me.id(), id);
    }

    // Home Charger Availability Calendar
    @GetMapping("/listings/{id}/calendar")
    public CalendarResponse calendar(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                     @RequestParam(required = false) String month) {
        return listings.calendar(me.id(), id, month);
    }

    @PutMapping("/listings/{id}/hours")
    public HoursResponse hours(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                               @Valid @RequestBody HoursRequest req) {
        return listings.setHours(me.id(), id, req.windows());
    }

    @PostMapping("/listings/{id}/blocked")
    public CalendarResponse block(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                  @Valid @RequestBody BlockDateRequest req) {
        return listings.block(me.id(), id, req);
    }

    @DeleteMapping("/listings/{id}/blocked/{date}")
    public CalendarResponse unblock(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                    @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return listings.unblock(me.id(), id, date);
    }

    // Rating System — host replies
    @GetMapping("/reviews")
    public List<ReviewResponse> reviews(@AuthenticationPrincipal AuthUser me) {
        return reviews.forHost(me.id());
    }

    @PostMapping("/reviews/{id}/reply")
    public ReviewResponse reply(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                @Valid @RequestBody ReplyRequest req) {
        return reviews.reply(me.id(), id, req.reply());
    }
}
