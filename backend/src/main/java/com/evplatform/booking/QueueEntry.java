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
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.LocalDateTime;

/** Module 5 — a driver waiting in a station's virtual queue (first come, first served). */
@Entity
@Table(name = "queue_entries")
public class QueueEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_id")
    private Station station;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QueueStatus status = QueueStatus.WAITING;

    private int currentPercent;
    private int targetPercent;
    /** Expected session length of this driver (used for everyone behind them). */
    private int sessionMinutes;

    @Column(nullable = false)
    private LocalDateTime joinedAt;

    /** Charger offered when the driver's turn came. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offered_charger_id")
    private Charger offeredCharger;

    private LocalDateTime notifiedAt;
    private LocalDateTime claimDeadline;
    private LocalDateTime closedAt;

    @Version
    private long version;

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public Station getStation() { return station; }
    public void setStation(Station station) { this.station = station; }
    public QueueStatus getStatus() { return status; }
    public void setStatus(QueueStatus status) { this.status = status; }
    public int getCurrentPercent() { return currentPercent; }
    public void setCurrentPercent(int currentPercent) { this.currentPercent = currentPercent; }
    public int getTargetPercent() { return targetPercent; }
    public void setTargetPercent(int targetPercent) { this.targetPercent = targetPercent; }
    public int getSessionMinutes() { return sessionMinutes; }
    public void setSessionMinutes(int sessionMinutes) { this.sessionMinutes = sessionMinutes; }
    public LocalDateTime getJoinedAt() { return joinedAt; }
    public void setJoinedAt(LocalDateTime joinedAt) { this.joinedAt = joinedAt; }
    public Charger getOfferedCharger() { return offeredCharger; }
    public void setOfferedCharger(Charger offeredCharger) { this.offeredCharger = offeredCharger; }
    public LocalDateTime getNotifiedAt() { return notifiedAt; }
    public void setNotifiedAt(LocalDateTime notifiedAt) { this.notifiedAt = notifiedAt; }
    public LocalDateTime getClaimDeadline() { return claimDeadline; }
    public void setClaimDeadline(LocalDateTime claimDeadline) { this.claimDeadline = claimDeadline; }
    public LocalDateTime getClosedAt() { return closedAt; }
    public void setClosedAt(LocalDateTime closedAt) { this.closedAt = closedAt; }
}
