package com.evplatform.cost;

import com.evplatform.common.ApiException;
import com.evplatform.cost.CostCalculator.Estimate;
import com.evplatform.cost.dto.CostDtos.ChargerEstimate;
import com.evplatform.cost.dto.CostDtos.EstimateRequest;
import com.evplatform.cost.dto.CostDtos.EstimateResponse;
import com.evplatform.cost.dto.CostDtos.OffPeakTip;
import com.evplatform.cost.dto.CostDtos.PeakInfo;
import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.PricingModel;
import com.evplatform.station.Station;
import com.evplatform.station.StationRepository;
import com.evplatform.station.StationService;
import com.evplatform.station.dto.StationDtos.VehicleBrief;
import com.evplatform.vehicle.Vehicle;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Module 4 — Pre Charge Cost Preview for one station: every charger, cheapest, fastest, off-peak tip. */
@Service
@Transactional(readOnly = true)
public class CostService {

    private final StationService stationService;
    private final StationRepository stations;
    private final Clock clock;

    public CostService(StationService stationService, StationRepository stations, Clock clock) {
        this.stationService = stationService;
        this.stations = stations;
        this.clock = clock;
    }

    public EstimateResponse estimate(Long userId, EstimateRequest req) {
        Vehicle v = stationService.vehicleOf(userId, req.vehicleId());
        Station s = stations.findWithDetailsById(req.stationId())
                .filter(Station::isVisibleToDrivers)
                .orElseThrow(() -> ApiException.notFound("Station not found"));

        int current = req.currentPercent() != null ? req.currentPercent() : v.getCurrentBatteryPercent();
        int target = req.targetPercent() != null ? req.targetPercent() : (current >= 80 ? 100 : 80);
        if (current >= 100) {
            throw ApiException.badRequest("The battery is already full");
        }
        if (target <= current) {
            throw ApiException.badRequest("Target battery must be higher than current battery (" + current + "%)");
        }
        LocalTime start = req.startTime() != null
                ? LocalTime.parse(req.startTime())
                : LocalTime.now(clock).truncatedTo(ChronoUnit.MINUTES);

        List<Charger> chargers = s.getChargers().stream()
                .filter(c -> req.chargerId() == null || c.getId().equals(req.chargerId()))
                .toList();
        if (chargers.isEmpty()) {
            throw ApiException.notFound("Charger not found at this station");
        }

        List<ChargerEstimate> estimates = chargers.stream()
                .map(c -> toDto(c, CostCalculator.estimate(v, c, s, current, target, start)))
                .toList();

        List<ChargerEstimate> usable = estimates.stream()
                .filter(ChargerEstimate::compatible)
                .filter(e -> e.status() != ChargerStatus.OUT_OF_SERVICE)
                .toList();
        Optional<ChargerEstimate> cheapest = usable.stream()
                .min(Comparator.comparing(ChargerEstimate::cost).thenComparingInt(ChargerEstimate::minutes));
        Optional<ChargerEstimate> fastest = usable.stream()
                .min(Comparator.comparingInt(ChargerEstimate::minutes).thenComparing(ChargerEstimate::cost));

        PeakInfo peak = s.hasPeakPricing()
                ? new PeakInfo(s.getPeakStart(), s.getPeakEnd(), s.getPeakMultiplier(), s.isPeakAt(start))
                : null;

        OffPeakTip tip = cheapest.flatMap(best -> offPeakTip(v, s, chargers, best, current, target)).orElse(null);

        BigDecimal batteryKwh = v.getBatteryCapacityKwh()
                .multiply(BigDecimal.valueOf(target - current))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        return new EstimateResponse(VehicleBrief.from(v), s.getId(), s.getName(), current, target, batteryKwh,
                start, peak, estimates,
                cheapest.map(ChargerEstimate::chargerId).orElse(null),
                fastest.map(ChargerEstimate::chargerId).orElse(null),
                tip);
    }

    /** If the cheapest session touches peak hours, price it again starting when the peak ends. */
    private Optional<OffPeakTip> offPeakTip(Vehicle v, Station s, List<Charger> chargers, ChargerEstimate best,
                                            int current, int target) {
        if (!s.hasPeakPricing() || best.peakMinutes() == 0 || best.pricingModel() == PricingModel.FIXED) {
            return Optional.empty();
        }
        Charger charger = chargers.stream().filter(c -> c.getId().equals(best.chargerId())).findFirst().orElseThrow();
        Estimate later = CostCalculator.estimate(v, charger, s, current, target, s.getPeakEnd());
        BigDecimal savings = best.cost().subtract(later.cost());
        if (savings.compareTo(BigDecimal.ONE) < 0) {
            return Optional.empty();
        }
        return Optional.of(new OffPeakTip(s.getPeakEnd(), charger.getId(), charger.getLabel(), later.cost(), savings));
    }

    private static ChargerEstimate toDto(Charger c, Estimate e) {
        return new ChargerEstimate(c.getId(), c.getLabel(), c.getConnectorType(), c.getStatus(), c.getPricingModel(),
                CostCalculator.priceLabel(c), e.compatible(), e.note(), e.effectivePowerKw(), e.energyKwh(),
                e.minutes(), e.peakMinutes(), e.cost(), e.peakSurcharge());
    }
}
