package com.durwankur.trainingcenter.repair;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.RepairStatus;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/repairs")
@RequiredArgsConstructor
public class RepairController {
    private final RepairService repairService;
    private final CurrentUser currentUser;

    @PostMapping
    public ApiResponse<RepairDtos.RepairResponse> create(@Valid @RequestBody RepairDtos.CreateRepairRequest req) {
        return ApiResponse.ok("Repair request created", repairService.create(currentUser.get(), req));
    }

    @GetMapping
    public ApiResponse<PageResponse<RepairDtos.RepairResponse>> myRepairs(
            @RequestParam(required = false) RepairStatus status,
            @PageableDefault(size = 10) Pageable pageable) {
        return ApiResponse.ok("Repairs loaded", repairService.mine(currentUser.get(), status, pageable));
    }

    @GetMapping("/{id}")
    public ApiResponse<RepairDtos.RepairResponse> detail(@PathVariable UUID id) {
        return ApiResponse.ok("Repair loaded", repairService.detail(id, currentUser.get()));
    }

    // ── Admin endpoints ──
    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF','TECHNICIAN')")
    public ApiResponse<PageResponse<RepairDtos.RepairResponse>> adminAll(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) RepairStatus status,
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.ok("All repairs", repairService.all(keyword, status, pageable));
    }

    @PostMapping("/admin/{id}/updates")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF','TECHNICIAN')")
    public ApiResponse<RepairDtos.RepairResponse> addUpdate(
            @PathVariable UUID id, @RequestBody RepairDtos.UpdateRepairRequest req) {
        return ApiResponse.ok("Repair updated", repairService.update(id, req, currentUser.get()));
    }
}
