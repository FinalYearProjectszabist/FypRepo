package com.evplatform.marketplace.dto;

import com.evplatform.common.ValidationRules;
import com.evplatform.marketplace.BusinessType;
import com.evplatform.marketplace.HostType;
import com.evplatform.marketplace.VerificationStatus;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.Facility;
import com.evplatform.station.PricingModel;
import com.evplatform.station.StationCategory;
import com.evplatform.vehicle.ConnectorType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

/** Request/response bodies of Module 6 — Charger Marketplace. */
public final class MarketplaceDtos {

    private MarketplaceDtos() {}

    public static final String CNIC = "^\\d{5}-\\d{7}-\\d$";
    public static final String CNIC_MSG = "CNIC must look like 12345-1234567-1";
    public static final String REG_NO = "^[A-Za-z0-9-]{5,20}$";
    public static final String REG_NO_MSG = "NTN / registration number must be 5-20 letters, digits or -";

    // ---------- Host profile / Business Partner Registration ----------

    public record HostProfileRequest(
            @NotNull(message = "Choose home owner or business") HostType hostType,
            @NotBlank(message = "Display name is required")
            @Size(min = 3, max = 80, message = "Display name must be 3-80 characters") String displayName,
            /** Required for businesses. */
            BusinessType businessType,
            /** NTN / SECP number — required for businesses. */
            @Pattern(regexp = REG_NO, message = REG_NO_MSG) String registrationNumber,
            /** Required for home owners. */
            @Pattern(regexp = CNIC, message = CNIC_MSG) String cnic,
            @NotBlank(message = "Contact phone is required")
            @Pattern(regexp = ValidationRules.PHONE_PK, message = ValidationRules.PHONE_MSG) String contactPhone,
            @NotBlank(message = "Address is required")
            @Size(min = 5, max = 200, message = "Address must be 5-200 characters") String address,
            @NotBlank(message = "City is required")
            @Size(min = 2, max = 60, message = "City must be 2-60 characters") String city,
            @Size(max = 500, message = "About must be at most 500 characters") String about) {}

    public record HostProfileResponse(
            Long id, HostType hostType, String displayName, BusinessType businessType, String registrationNumber,
            /** Masked for the host: 12345-*******-1. Full for admins. */
            String cnic, String contactPhone, String address, String city, String about,
            VerificationStatus status, Instant submittedAt, Instant reviewedAt, String reviewNote,
            /** Badge the host's listings show once verified. */
            String badgeLabel,
            /** Admin view only. */
            Long userId, String userName, String userEmail, Integer listingCount) {}

    /** GET /api/host/profile — profile is null until the host registers. */
    public record HostProfileState(HostProfileResponse profile, boolean canEditIdentity) {}

    public record RejectRequest(
            @NotBlank(message = "Tell the host why")
            @Size(max = 300, message = "Note must be at most 300 characters") String note) {}

    // ---------- Listings + Pricing Set ----------

    public record ChargerInput(
            /** Existing charger id when editing; null = new charger. */
            Long id,
            @NotBlank(message = "Charger label is required")
            @Size(max = 40, message = "Label must be at most 40 characters") String label,
            @NotNull(message = "Connector is required") ConnectorType connectorType,
            @NotNull(message = "Power is required")
            @DecimalMin(value = "3", message = "Power must be 3-350 kW")
            @DecimalMax(value = "350", message = "Power must be 3-350 kW") BigDecimal powerKw,
            @NotNull(message = "Pricing model is required") PricingModel pricingModel,
            /** PKR per kWh, per minute, or per session depending on the model. */
            @NotNull(message = "Price is required") @DecimalMin(value = "1", message = "Price is too low") BigDecimal price,
            /** AVAILABLE or OUT_OF_SERVICE (OCCUPIED comes from bookings). Default AVAILABLE. */
            ChargerStatus status) {}

    public record ListingRequest(
            @NotBlank(message = "Listing name is required")
            @Size(min = 3, max = 100, message = "Name must be 3-100 characters") String name,
            @Size(max = 500, message = "Description must be at most 500 characters") String description,
            @NotBlank(message = "Address is required")
            @Size(min = 5, max = 200, message = "Address must be 5-200 characters") String address,
            @NotBlank(message = "City is required")
            @Size(min = 2, max = 60, message = "City must be 2-60 characters") String city,
            /** Pakistan only. */
            @NotNull(message = "Pick the location on the map")
            @DecimalMin(value = "23.5", message = "Location must be in Pakistan")
            @DecimalMax(value = "37.2", message = "Location must be in Pakistan") Double latitude,
            @NotNull(message = "Pick the location on the map")
            @DecimalMin(value = "60.8", message = "Location must be in Pakistan")
            @DecimalMax(value = "77.9", message = "Location must be in Pakistan") Double longitude,
            Set<Facility> facilities,
            @NotEmpty(message = "Add at least one charger")
            @Size(max = 10, message = "At most 10 chargers per listing") List<@Valid ChargerInput> chargers,
            /** Optional peak window; send all three or none. */
            LocalTime peakStart, LocalTime peakEnd,
            @DecimalMin(value = "1.0", message = "Peak multiplier must be 1.0-2.0")
            @DecimalMax(value = "2.0", message = "Peak multiplier must be 1.0-2.0") BigDecimal peakMultiplier) {}

    public record ListedRequest(@NotNull(message = "listed is required") Boolean listed) {}

    public record HostCharger(Long id, String label, ConnectorType connectorType, BigDecimal powerKw,
                              PricingModel pricingModel, BigDecimal price,
                              /** Per-kWh equivalent drivers compare and filter by. */
                              BigDecimal pricePerKwh, String priceLabel, ChargerStatus status) {}

    public record HoursWindow(@NotNull(message = "Day is required") DayOfWeek day,
                              @NotNull(message = "Opening time is required") LocalTime opensAt,
                              /** 23:59 = until midnight. */
                              @NotNull(message = "Closing time is required") LocalTime closesAt) {}

    public record ListingResponse(
            Long id, String name, String description, StationCategory category, String address, String city,
            double latitude, double longitude, Set<Facility> facilities, List<HostCharger> chargers,
            LocalTime peakStart, LocalTime peakEnd, BigDecimal peakMultiplier,
            boolean listed, VerificationStatus verificationStatus, String badge,
            /** Why it isn't shown to drivers yet, or null when live. */
            String visibilityNote,
            BigDecimal rating, int reviewCount, String hoursToday, List<HoursWindow> weeklyHours,
            int upcomingBookings, int completedSessions, BigDecimal earnings) {}

    public record ListingList(List<ListingResponse> listings, int upcomingBookings, int completedSessions,
                              BigDecimal earnings, BigDecimal averageRating) {}

    // ---------- Availability Calendar ----------

    public record HoursRequest(
            @NotEmpty(message = "Add at least one opening window — pause the listing to close it completely")
            @Size(max = 21, message = "At most 3 windows per day") List<@Valid HoursWindow> windows) {}

    public record HoursResponse(List<HoursWindow> windows,
                                /** Upcoming bookings that now fall outside the hours — they still stand. */
                                int bookingsOutsideHours) {}

    public record BlockDateRequest(@NotNull(message = "Date is required") LocalDate date,
                                   @Size(max = 100, message = "Reason must be at most 100 characters") String reason) {}

    public record CalendarBooking(Long id, String reference, LocalDateTime startAt, LocalDateTime endAt,
                                  String chargerLabel, String driverName, String status) {}

    public record CalendarDay(LocalDate date, String hours, boolean open, boolean blocked, String blockReason,
                              boolean past, List<CalendarBooking> bookings) {}

    public record CalendarResponse(String month, LocalDate today, List<HoursWindow> weeklyHours,
                                   List<CalendarDay> days) {}

    // ---------- Rating System ----------

    public record ReviewRequest(
            @NotNull(message = "Choose 1-5 stars")
            @Min(value = 1, message = "Choose 1-5 stars") @Max(value = 5, message = "Choose 1-5 stars") Integer stars,
            @Size(max = 500, message = "Comment must be at most 500 characters") String comment) {}

    public record ReplyRequest(
            @NotBlank(message = "Reply can't be empty")
            @Size(max = 500, message = "Reply must be at most 500 characters") String reply) {}

    public record ReviewResponse(Long id, Long stationId, String stationName, int stars, String comment,
                                 String authorName, LocalDateTime createdAt, String ownerReply,
                                 LocalDateTime repliedAt) {}

    public record ReviewSummary(BigDecimal rating, int reviewCount,
                                /** Index 0 = 1 star … index 4 = 5 stars (written reviews on the platform). */
                                List<Long> distribution, List<ReviewResponse> reviews, String hostName) {}
}
