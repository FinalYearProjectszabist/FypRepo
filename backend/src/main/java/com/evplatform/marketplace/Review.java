package com.evplatform.marketplace;

import com.evplatform.booking.Booking;
import com.evplatform.station.Station;
import com.evplatform.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/** A driver's rating of a station after a completed booking (Module 6 — Rating System). One per booking. */
@Entity
@Table(name = "reviews", indexes = @Index(name = "idx_review_station", columnList = "station_id, created_at"))
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_id")
    private Station station;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "booking_id", unique = true)
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private int stars;

    @Column(length = 500)
    private String comment;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(length = 500)
    private String ownerReply;

    private LocalDateTime repliedAt;

    protected Review() {}

    public Review(Station station, Booking booking, User user, int stars, String comment, LocalDateTime createdAt) {
        this.station = station;
        this.booking = booking;
        this.user = user;
        this.stars = stars;
        this.comment = comment;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public Station getStation() { return station; }
    public Booking getBooking() { return booking; }
    public User getUser() { return user; }
    public int getStars() { return stars; }
    public String getComment() { return comment; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public String getOwnerReply() { return ownerReply; }
    public LocalDateTime getRepliedAt() { return repliedAt; }

    public void reply(String text, LocalDateTime at) {
        this.ownerReply = text;
        this.repliedAt = at;
    }
}
