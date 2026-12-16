package com.evplatform.booking;

import com.evplatform.station.Charger;
import com.evplatform.station.Station;
import com.evplatform.user.User;
import com.evplatform.vehicle.Vehicle;
import jakarta.persistence.Column;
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
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;

/** Module 5 — one reserved time slot on one charger. Times are Pakistan local time. */
@Entity
@Table(name = "bookings", indexes = {
        @Index(name = "idx_booking_charger_time", columnList = "charger_id,start_at,end_at"),
        @Index(name = "idx_booking_user", columnList = "user_id,start_at")})
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Short code shown to the driver and the station, e.g. EV-7K3P9Q. */
    @Column(nullable = false, unique = true, length = 12)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_id")
    private Station station;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "charger_id")
    private Charger charger;

    @Column(name = "start_at", nullable = false)
    private LocalDateTime startAt;

    @Column(name = "end_at", nullable = false)
    private LocalDateTime endAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BookingStatus status = BookingStatus.CONFIRMED;

    private int currentPercent;
    private int targetPercent;

    @Column(precision = 8, scale = 2)
    private BigDecimal energyKwh;

    @Column(precision = 10, scale = 0)
    private BigDecimal estimatedCost;

    @Column(nullable = false)
    private LocalDateTime createdAt;
    private LocalDateTime checkedInAt;
    private LocalDateTime finishedAt;
    private LocalDateTime cancelledAt;

    @Column(length = 200)
    private String cancelReason;

    private boolean lateCancellation;
    private int rescheduleCount;

    private LocalDateTime reminderSentAt;
    /** First overstay warning (slot ended, still charging). */
    private LocalDateTime overstayWarnedAt;
    /** Overstay alert after the grace period. */
    private LocalDateTime overstayAlertedAt;
    /** Minutes over the slot when the session was finished. */
    private Integer overstayMinutes;

    /** Stars the driver gave after the session (Module 6 — Rating System); null = not rated yet. */
    private Integer reviewStars;

    @Version
    private long version;

    public int durationMinutes() {
        return (int) Duration.between(startAt, endAt).toMinutes();
    }

    /** Minutes past the slot end right now (0 when not overstaying). */
    public int overstayAt(LocalDateTime now) {
        if (status != BookingStatus.CHARGING || !now.isAfter(endAt)) {
            return 0;
        }
        return (int) Duration.between(endAt, now).toMinutes();
    }

    public Long getId() { return id; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public Station getStation() { return station; }
    public void setStation(Station station) { this.station = station; }
    public Charger getCharger() { return charger; }
    public void setCharger(Charger charger) { this.charger = charger; }
    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }
    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }
    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus status) { this.status = status; }
    public int getCurrentPercent() { return currentPercent; }
    public void setCurrentPercent(int currentPercent) { this.currentPercent = currentPercent; }
    public int getTargetPercent() { return targetPercent; }
    public void setTargetPercent(int targetPercent) { this.targetPercent = targetPercent; }
    public BigDecimal getEnergyKwh() { return energyKwh; }
    public void setEnergyKwh(BigDecimal energyKwh) { this.energyKwh = energyKwh; }
    public BigDecimal getEstimatedCost() { return estimatedCost; }
    public void setEstimatedCost(BigDecimal estimatedCost) { this.estimatedCost = estimatedCost; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getCheckedInAt() { return checkedInAt; }
    public void setCheckedInAt(LocalDateTime checkedInAt) { this.checkedInAt = checkedInAt; }
    public LocalDateTime getFinishedAt() { return finishedAt; }
    public void setFinishedAt(LocalDateTime finishedAt) { this.finishedAt = finishedAt; }
    public LocalDateTime getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(LocalDateTime cancelledAt) { this.cancelledAt = cancelledAt; }
    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }
    public boolean isLateCancellation() { return lateCancellation; }
    public void setLateCancellation(boolean lateCancellation) { this.lateCancellation = lateCancellation; }
    public int getRescheduleCount() { return rescheduleCount; }
    public void setRescheduleCount(int rescheduleCount) { this.rescheduleCount = rescheduleCount; }
    public LocalDateTime getReminderSentAt() { return reminderSentAt; }
    public void setReminderSentAt(LocalDateTime reminderSentAt) { this.reminderSentAt = reminderSentAt; }
    public LocalDateTime getOverstayWarnedAt() { return overstayWarnedAt; }
    public void setOverstayWarnedAt(LocalDateTime overstayWarnedAt) { this.overstayWarnedAt = overstayWarnedAt; }
    public LocalDateTime getOverstayAlertedAt() { return overstayAlertedAt; }
    public void setOverstayAlertedAt(LocalDateTime overstayAlertedAt) { this.overstayAlertedAt = overstayAlertedAt; }
    public Integer getReviewStars() { return reviewStars; }
    public void setReviewStars(Integer reviewStars) { this.reviewStars = reviewStars; }

    public Integer getOverstayMinutes() { return overstayMinutes; }
    public void setOverstayMinutes(Integer overstayMinutes) { this.overstayMinutes = overstayMinutes; }
}
