package com.evplatform.marketplace;

import com.evplatform.common.ApiException;
import com.evplatform.marketplace.dto.MarketplaceDtos.HostProfileRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.HostProfileResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.HostProfileState;
import com.evplatform.notification.NotificationService;
import com.evplatform.notification.NotificationType;
import com.evplatform.station.Station;
import com.evplatform.station.StationRepository;
import com.evplatform.user.User;
import com.evplatform.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Module 6 — Business Partner Registration + Verification Badge.
 * A station owner registers as a home owner or a business; an admin verifies the details. Only listings of
 * verified hosts are shown to drivers, with the badge.
 */
@Service
public class HostService {

    private final HostProfileRepository profiles;
    private final UserRepository users;
    private final StationRepository stations;
    private final NotificationService notifications;
    private final Clock clock;

    public HostService(HostProfileRepository profiles, UserRepository users, StationRepository stations,
                       NotificationService notifications, Clock clock) {
        this.profiles = profiles;
        this.users = users;
        this.stations = stations;
        this.notifications = notifications;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public HostProfileState mine(Long userId) {
        return profiles.findByUserId(userId)
                .map(p -> new HostProfileState(toResponse(p, false), p.getStatus() != VerificationStatus.VERIFIED))
                .orElse(new HostProfileState(null, true));
    }

    /** The signed-in host's profile, or 400 PROFILE_REQUIRED. */
    @Transactional(readOnly = true)
    public HostProfile require(Long userId) {
        return profiles.findByUserId(userId).orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                "PROFILE_REQUIRED", "Complete your host registration first"));
    }

    @Transactional
    public HostProfileState save(Long userId, HostProfileRequest req) {
        boolean business = req.hostType() == HostType.BUSINESS;
        if (business && req.businessType() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BUSINESS_TYPE_REQUIRED", "Choose the type of business");
        }
        if (business && blank(req.registrationNumber())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REGISTRATION_REQUIRED",
                    "Businesses must give their NTN / SECP registration number");
        }
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        HostProfile p = profiles.findByUserId(userId).orElse(null);
        boolean created = p == null;
        if (created) {
            p = new HostProfile(user);
        }
        // The app only sees the masked CNIC, so an empty CNIC on an edit keeps the saved one.
        String cnic = !blank(req.cnic()) ? req.cnic().trim() : created ? null : p.getCnic();
        if (!business && cnic == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CNIC_REQUIRED", "Home owners must give their CNIC");
        }
        String regNo = business ? req.registrationNumber().trim().toUpperCase() : null;
        if (!created && p.getStatus() == VerificationStatus.VERIFIED
                && (p.getHostType() != req.hostType() || !Objects.equals(p.getRegistrationNumber(), regNo)
                    || !Objects.equals(p.getCnic(), cnic))) {
            throw new ApiException(HttpStatus.CONFLICT, "VERIFIED_LOCKED",
                    "Your identity details are verified — contact support to change the host type, CNIC or NTN");
        }
        if (!created && p.getHostType() != req.hostType() && stations.countByOwnerId(userId) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "HAS_LISTINGS",
                    "You already have listings — the host type can't be changed");
        }
        p.setHostType(req.hostType());
        p.setDisplayName(req.displayName().trim());
        p.setBusinessType(business ? req.businessType() : null);
        p.setRegistrationNumber(regNo);
        p.setCnic(cnic);
        p.setContactPhone(req.contactPhone().trim());
        p.setAddress(req.address().trim());
        p.setCity(req.city().trim());
        p.setAbout(blank(req.about()) ? null : req.about().trim());
        if (p.getStatus() != VerificationStatus.VERIFIED) {
            // New or corrected details go (back) to the admin queue.
            p.setStatus(VerificationStatus.PENDING);
            p.setSubmittedAt(Instant.now(clock));
            p.setReviewNote(null);
            p.setReviewedAt(null);
            setListingStatus(userId, VerificationStatus.PENDING);
        }
        profiles.save(p);
        return new HostProfileState(toResponse(p, false), p.getStatus() != VerificationStatus.VERIFIED);
    }

    // ---------- admin ----------

    @Transactional(readOnly = true)
    public List<HostProfileResponse> list(VerificationStatus status) {
        List<HostProfile> list = status == null ? profiles.findAllByOrderBySubmittedAtDesc()
                : profiles.findByStatusOrderBySubmittedAtAsc(status);
        return list.stream().map(p -> toResponse(p, true)).toList();
    }

    @Transactional
    public HostProfileResponse verify(Long profileId) {
        HostProfile p = profiles.findById(profileId).orElseThrow(() -> ApiException.notFound("Host not found"));
        p.setStatus(VerificationStatus.VERIFIED);
        p.setReviewedAt(Instant.now(clock));
        p.setReviewNote(null);
        setListingStatus(p.getUser().getId(), VerificationStatus.VERIFIED);
        notifications.notify(p.getUser(), NotificationType.HOST_VERIFIED, "You're verified!",
                p.getDisplayName() + " is now a verified " + (p.getHostType() == HostType.BUSINESS ? "business partner" : "host")
                        + ". Your listings are live for drivers with the \"" + badgeLabel(p) + "\" badge.", null);
        return toResponse(p, true);
    }

    @Transactional
    public HostProfileResponse reject(Long profileId, String note) {
        HostProfile p = profiles.findById(profileId).orElseThrow(() -> ApiException.notFound("Host not found"));
        p.setStatus(VerificationStatus.REJECTED);
        p.setReviewedAt(Instant.now(clock));
        p.setReviewNote(note.trim());
        setListingStatus(p.getUser().getId(), VerificationStatus.REJECTED);
        notifications.notify(p.getUser(), NotificationType.HOST_REJECTED, "Verification needs changes",
                "We couldn't verify " + p.getDisplayName() + ".\n\nReason: " + note.trim()
                        + "\n\nUpdate your host details in the app and we'll check again. Your listings stay hidden until then.",
                null);
        return toResponse(p, true);
    }

    private void setListingStatus(Long ownerId, VerificationStatus status) {
        for (Station s : stations.findByOwnerId(ownerId)) {
            s.setVerificationStatus(status);
        }
    }

    // ---------- mapping ----------

    static String badgeLabel(HostProfile p) {
        return p.getHostType() == HostType.BUSINESS ? "Verified business" : "Verified host";
    }

    HostProfileResponse toResponse(HostProfile p, boolean admin) {
        User u = p.getUser();
        return new HostProfileResponse(p.getId(), p.getHostType(), p.getDisplayName(), p.getBusinessType(),
                p.getRegistrationNumber(), admin ? p.getCnic() : mask(p.getCnic()), p.getContactPhone(),
                p.getAddress(), p.getCity(), p.getAbout(), p.getStatus(), p.getSubmittedAt(), p.getReviewedAt(),
                p.getReviewNote(), badgeLabel(p),
                admin ? u.getId() : null, admin ? u.getFullName() : null, admin ? u.getEmail() : null,
                admin ? (int) stations.countByOwnerId(u.getId()) : null);
    }

    static String mask(String cnic) {
        return cnic == null || cnic.length() < 15 ? cnic : cnic.substring(0, 6) + "*******" + cnic.substring(13);
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }
}
