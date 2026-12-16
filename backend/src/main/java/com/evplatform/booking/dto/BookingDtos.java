package com.evplatform.booking.dto;

import com.evplatform.booking.BookingStatus;
import com.evplatform.booking.QueueStatus;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.PricingModel;
import com.evplatform.station.StationStatus;
import com.evplatform.vehicle.ConnectorType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class BookingDtos {

    private BookingDtos() {}

    // ---------- Real Time Availability ----------

    public enum LiveState { FREE, RESERVED_SOON, RESERVED, IN_USE, OVERSTAY, HELD_FOR_QUEUE, OUT_OF_SERVICE }

    public record ChargerLive(Long chargerId, String label, ConnectorType connectorType, BigDecimal powerKw,
                              LiveState state,
                              /** When it becomes free (busy states only). */
                              LocalDateTime busyUntil,
                              /** Minutes it stays free before the next booking (FREE states; null = rest of the day). */
                              Integer freeForMinutes,
                              LocalDateTime nextBookingAt) {}

    public record StationAvailability(Long stationId, StationStatus stationStatus, LocalDateTime checkedAt,
                                      int freeNow, int totalChargers, int queueLength, List<ChargerLive> chargers) {}

    // ---------- Time Slot Booking ----------

    public record SlotsQuery(
            @NotNull(message = "Vehicle is required") Long vehicleId,
            @NotNull(message = "Station is required") Long stationId,
            Long chargerId,
            /** Defaults to today. */
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Min(value = 0, message = "Current battery must be 0-99%") @Max(value = 99, message = "Current battery must be 0-99%")
            Integer currentPercent,
            @Min(value = 1, message = "Target battery must be 1-100%") @Max(value = 100, message = "Target battery must be 1-100%")
            Integer targetPercent,
            /** Ignore this booking's own slot (reschedule). */
            Long rescheduleBookingId) {}

    public record Slot(LocalDateTime start, LocalDateTime end, boolean available, BigDecimal cost, boolean peak) {}

    public record ChargerSlots(Long chargerId, String label, ConnectorType connectorType, BigDecimal powerKw,
                               ChargerStatus status, String priceLabel, boolean compatible, String note,
                               Integer durationMinutes, BigDecimal energyKwh, List<Slot> slots) {}

    public record SlotsResponse(Long stationId, String stationName, LocalDate date, int currentPercent,
                                int targetPercent, List<LocalDate> bookableDates,
                                /** Why there are no slots (station closed for maintenance…), else null. */
                                String unavailableReason,
                                List<ChargerSlots> chargers) {}

    public record CreateBookingRequest(
            @NotNull(message = "Vehicle is required") Long vehicleId,
            @NotNull(message = "Station is required") Long stationId,
            @NotNull(message = "Pick a charger") Long chargerId,
            @NotNull(message = "Pick a time slot") LocalDateTime startAt,
            @Min(value = 0, message = "Current battery must be 0-99%") @Max(value = 99, message = "Current battery must be 0-99%")
            Integer currentPercent,
            @Min(value = 1, message = "Target battery must be 1-100%") @Max(value = 100, message = "Target battery must be 1-100%")
            Integer targetPercent) {}

    public record RescheduleRequest(
            @NotNull(message = "Pick a new time slot") LocalDateTime startAt,
            /** Optional: move to another charger at the same station. */
            Long chargerId) {}

    public record CancelRequest(@Size(max = 200, message = "Reason must be at most 200 characters") String reason) {}

    public record BookingResponse(
            Long id, String reference, BookingStatus status,
            Long stationId, String stationName, String stationAddress, double latitude, double longitude,
            Long chargerId, String chargerLabel, ConnectorType connectorType, BigDecimal powerKw,
            PricingModel pricingModel, String priceLabel,
            Long vehicleId, String vehicleName,
            LocalDateTime startAt, LocalDateTime endAt, int durationMinutes,
            int currentPercent, int targetPercent, BigDecimal energyKwh, BigDecimal estimatedCost,
            LocalDateTime createdAt, LocalDateTime checkedInAt, LocalDateTime finishedAt,
            LocalDateTime cancelledAt, String cancelReason, boolean lateCancellation,
            int rescheduleCount, int reschedulesLeft,
            /** Actions the driver can take right now. */
            boolean canCheckIn, boolean canFinish, boolean canCancel, boolean canReschedule,
            LocalDateTime checkInOpensAt, LocalDateTime noShowAt,
            /** Cancelling after this is a late cancellation; lateCancelNow = it is already past that. */
            LocalDateTime freeCancelUntil, boolean lateCancelNow,
            /** Live overstay while charging, or the final figure after finishing. */
            int overstayMinutes, boolean overstaying,
            /** Rating System (Module 6): can rate now / stars already given. */
            boolean canReview, Integer reviewStars) {}

    public record BookingList(List<BookingResponse> upcoming, List<BookingResponse> past) {}

    // ---------- Virtual Queue ----------

    public record JoinQueueRequest(
            @NotNull(message = "Vehicle is required") Long vehicleId,
            @NotNull(message = "Station is required") Long stationId,
            @Min(value = 0, message = "Current battery must be 0-99%") @Max(value = 99, message = "Current battery must be 0-99%")
            Integer currentPercent,
            @Min(value = 1, message = "Target battery must be 1-100%") @Max(value = 100, message = "Target battery must be 1-100%")
            Integer targetPercent) {}

    public record QueueResponse(
            Long id, QueueStatus status, Long stationId, String stationName, Long vehicleId, String vehicleName,
            LocalDateTime joinedAt,
            /** 1 = next in line. */
            int position, int peopleAhead, int queueLength,
            int estimatedWaitMinutes, LocalDateTime estimatedStartAt, int sessionMinutes,
            int currentPercent, int targetPercent,
            /** Filled when it's this driver's turn (NOTIFIED). */
            Long offeredChargerId, String offeredChargerLabel, LocalDateTime claimDeadline) {}

    public record MyQueue(QueueResponse entry) {}
}
