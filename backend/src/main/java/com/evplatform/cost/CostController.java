package com.evplatform.cost;

import com.evplatform.cost.dto.CostDtos.EstimateRequest;
import com.evplatform.cost.dto.CostDtos.EstimateResponse;
import com.evplatform.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Module 4 — Cost Calculator. DRIVER only (needs the driver's vehicle). */
@RestController
@RequestMapping("/api/cost")
public class CostController {

    private final CostService costService;

    public CostController(CostService costService) {
        this.costService = costService;
    }

    /** Pre-charge cost preview: kWh, time, peak/off-peak price for each charger at a station. */
    @PostMapping("/estimate")
    public EstimateResponse estimate(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody EstimateRequest req) {
        return costService.estimate(me.id(), req);
    }
}
