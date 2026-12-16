package com.evplatform.station;

import com.evplatform.user.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import com.evplatform.marketplace.VerificationStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;
import org.hibernate.annotations.BatchSize;

/**
 * A charging location (public station, business or home charger).
 * Created by station owners (Owner Management module); searched by drivers here.
 */
@Entity
@Table(name = "stations", indexes = @Index(name = "idx_station_lat_lng", columnList = "latitude, longitude"))
public class Station {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 500)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StationCategory category;

    @Column(nullable = false, length = 200)
    private String address;

    @Column(nullable = false, length = 60)
    private String city;

    @Column(nullable = false)
    private double latitude;

    @Column(nullable = false)
    private double longitude;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StationStatus status = StationStatus.OPERATIONAL;

    private boolean open24Hours;

    private LocalTime opensAt;

    private LocalTime closesAt;

    /**
     * Peak-hour window (Module 4 — Peak and Off Peak Pricing), Pakistan local time. Prices are multiplied by
     * peakMultiplier inside the window. Null = no peak pricing at this station.
     */
    private LocalTime peakStart;

    private LocalTime peakEnd;

    @Column(precision = 4, scale = 2)
    private BigDecimal peakMultiplier;

    /** Average rating 0–5 (ratings themselves come with the Charger Marketplace module). */
    @Column(precision = 2, scale = 1)
    private BigDecimal rating = BigDecimal.ZERO;

    private int reviewCount;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "station_facilities", joinColumns = @JoinColumn(name = "station_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "facility", length = 30)
    private Set<Facility> facilities = EnumSet.noneOf(Facility.class);

    @OneToMany(mappedBy = "station", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private Set<Charger> chargers = new LinkedHashSet<>();

    /**
     * Weekly opening windows set by a host (Module 6). When empty the simple opensAt/closesAt/open24Hours
     * hours are used (seeded and older stations).
     */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "station_weekly_hours", joinColumns = @JoinColumn(name = "station_id"))
    @BatchSize(size = 50)
    private Set<WeeklyHours> weeklyHours = new LinkedHashSet<>();

    /** Days the host closed the charger. */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "station_blocked_dates", joinColumns = @JoinColumn(name = "station_id"))
    @BatchSize(size = 50)
    private Set<BlockedDate> blockedDates = new LinkedHashSet<>();

    /** Host paused the listing (hidden from drivers). Null in older rows = listed. */
    private Boolean listed;

    /** Listing verification (Module 6). Null in older rows / platform stations = verified. */
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private VerificationStatus verificationStatus;

    /** Station owner; null for platform-listed public stations. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    private Instant createdAt;

    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public void addCharger(Charger charger) {
        charger.setStation(this);
        chargers.add(charger);
    }

    /** Open at this date and time: host calendar (weekly windows + blocked days), else the simple hours. */
    public boolean isOpenAt(LocalDateTime dt) {
        if (blockedDates.stream().anyMatch(b -> b.getDate().equals(dt.toLocalDate()))) {
            return false;
        }
        if (!weeklyHours.isEmpty()) {
            return weeklyHours.stream().anyMatch(w -> w.covers(dt.getDayOfWeek(), dt.toLocalTime()));
        }
        return isOpenAt(dt.toLocalTime());
    }

    public boolean usesCalendar() {
        return !weeklyHours.isEmpty();
    }

    /** Opening hours on a date, e.g. "08:00–22:00", "Closed", "Open 24 hours". */
    public String hoursOn(LocalDate date) {
        if (blockedDates.stream().anyMatch(b -> b.getDate().equals(date))) {
            return "Closed";
        }
        if (weeklyHours.isEmpty()) {
            if (open24Hours) return "Open 24 hours";
            if (opensAt == null || closesAt == null) return null;
            return opensAt + "–" + closesAt;
        }
        String hours = weeklyHours.stream().filter(w -> w.getDay() == date.getDayOfWeek())
                .sorted(Comparator.comparing(WeeklyHours::getOpensAt))
                .map(w -> w.getOpensAt().equals(LocalTime.MIDNIGHT) && w.getClosesAt().equals(LocalTime.of(23, 59))
                        ? "Open 24 hours" : w.getOpensAt() + "–" + (w.getClosesAt().equals(LocalTime.of(23, 59)) ? "24:00" : w.getClosesAt()))
                .collect(Collectors.joining(", "));
        return hours.isEmpty() ? "Closed" : hours;
    }

    /** Shown to drivers and bookable: listed and verified (platform stations always are). */
    public boolean isVisibleToDrivers() {
        return !Boolean.FALSE.equals(listed)
                && (verificationStatus == null || verificationStatus == VerificationStatus.VERIFIED);
    }

    /** Text of the Verification Badge, or null when not verified. */
    public String badge() {
        if (verificationStatus != null && verificationStatus != VerificationStatus.VERIFIED) return null;
        if (owner == null) return "Platform verified";
        return category == StationCategory.BUSINESS ? "Verified business" : category == StationCategory.HOME ? "Verified host" : "Verified";
    }

    /** True when the station is open at the given local (Pakistan) time. Handles past-midnight hours. */
    public boolean isOpenAt(LocalTime time) {
        if (open24Hours || opensAt == null || closesAt == null) {
            return open24Hours;
        }
        if (opensAt.isBefore(closesAt)) {
            return !time.isBefore(opensAt) && time.isBefore(closesAt);
        }
        return !time.isBefore(opensAt) || time.isBefore(closesAt);
    }

    public boolean hasPeakPricing() {
        return peakStart != null && peakEnd != null && peakMultiplier != null && peakMultiplier.compareTo(BigDecimal.ONE) > 0;
    }

    /** True when the given local time is inside the peak window (handles windows past midnight). */
    public boolean isPeakAt(LocalTime time) {
        if (!hasPeakPricing()) {
            return false;
        }
        if (peakStart.isBefore(peakEnd)) {
            return !time.isBefore(peakStart) && time.isBefore(peakEnd);
        }
        return !time.isBefore(peakStart) || time.isBefore(peakEnd);
    }

    public Set<WeeklyHours> getWeeklyHours() { return weeklyHours; }
    public Set<BlockedDate> getBlockedDates() { return blockedDates; }
    public boolean isListed() { return !Boolean.FALSE.equals(listed); }
    public void setListed(boolean listed) { this.listed = listed; }
    public VerificationStatus getVerificationStatus() {
        return verificationStatus == null ? VerificationStatus.VERIFIED : verificationStatus;
    }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }

    public Long getId() { return id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public StationCategory getCategory() { return category; }
    public void setCategory(StationCategory category) { this.category = category; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }

    public StationStatus getStatus() { return status; }
    public void setStatus(StationStatus status) { this.status = status; }

    public boolean isOpen24Hours() { return open24Hours; }
    public void setOpen24Hours(boolean open24Hours) { this.open24Hours = open24Hours; }

    public LocalTime getOpensAt() { return opensAt; }
    public void setOpensAt(LocalTime opensAt) { this.opensAt = opensAt; }

    public LocalTime getClosesAt() { return closesAt; }
    public void setClosesAt(LocalTime closesAt) { this.closesAt = closesAt; }

    public LocalTime getPeakStart() { return peakStart; }
    public void setPeakStart(LocalTime peakStart) { this.peakStart = peakStart; }

    public LocalTime getPeakEnd() { return peakEnd; }
    public void setPeakEnd(LocalTime peakEnd) { this.peakEnd = peakEnd; }

    public BigDecimal getPeakMultiplier() { return peakMultiplier; }
    public void setPeakMultiplier(BigDecimal peakMultiplier) { this.peakMultiplier = peakMultiplier; }

    public BigDecimal getRating() { return rating; }
    public void setRating(BigDecimal rating) { this.rating = rating; }

    public int getReviewCount() { return reviewCount; }
    public void setReviewCount(int reviewCount) { this.reviewCount = reviewCount; }

    public Set<Facility> getFacilities() { return facilities; }
    public void setFacilities(Set<Facility> facilities) { this.facilities = facilities; }

    public Set<Charger> getChargers() { return chargers; }

    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
}
