package com.evplatform.cost.dto;

import com.evplatform.station.ChargerStatus;
import com.evplatform.station.PricingModel;
import com.evplatform.station.dto.StationDtos.VehicleBrief;
import com.evplatform.vehicle.ConnectorType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

public final class CostDtos {

    private CostDtos() {}

    public record EstimateRequest(
            @NotNull(message = "Select a vehicle") Long vehicleId,
            @NotNull(message = "Select a station") Long stationId,
            /** Optional: only this charger. Default: every charger at the station. */
            Long chargerId,
            /** Default: the vehicle's saved battery level. */
            @Min(value = 0, message = "Current battery must be 0-99%") @Max(value = 99, message = "Current battery must be 0-99%")
            Integer currentPercent,
            /** Default: 80 % (or 100 % if already at/above 80). */
            @Min(value = 1, message = "Target battery must be 1-100%") @Max(value = 100, message = "Target battery must be 1-100%")
            Integer targetPercent,
            /** "HH:mm" Pakistan time. Default: now. */
            @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Start time must look like 18:30")
            String startTime) {}

    public record PeakInfo(LocalTime start, LocalTime end, BigDecimal multiplier, boolean startsInPeak) {}

    public record ChargerEstimate(
            Long chargerId,
            String label,
            ConnectorType connectorType,
            ChargerStatus status,
            PricingModel pricingModel,
            String priceLabel,
            boolean compatible,
            String note,
            BigDecimal effectivePowerKw,
            BigDecimal energyKwh,
            int minutes,
            int peakMinutes,
            BigDecimal cost,
            BigDecimal peakSurcharge) {}

    /** "Start at 22:00 instead to save Rs 150" */
    public record OffPeakTip(LocalTime startTime, Long chargerId, String chargerLabel, BigDecimal cost, BigDecimal savings) {}

    public record EstimateResponse(
            VehicleBrief vehicle,
            Long stationId,
            String stationName,
            int currentPercent,
            int targetPercent,
            /** Energy that goes into the battery (kWh). */
            BigDecimal batteryKwh,
            LocalTime startTime,
            PeakInfo peak,
            List<ChargerEstimate> estimates,
            Long cheapestChargerId,
            Long fastestChargerId,
            OffPeakTip offPeakTip) {}
}
