package com.durwankur.trainingcenter.admin;

import com.durwankur.trainingcenter.audit.AuditDtos;
import com.durwankur.trainingcenter.visitor.VisitorService;
import java.util.Map;
import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import com.durwankur.trainingcenter.security.CurrentUser;
import com.durwankur.trainingcenter.user.UserDtos;
import com.durwankur.trainingcenter.user.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
@RequiredArgsConstructor
public class AdminController {
    private final AdminService adminService;
    private final UserService userService;
    private final AuditService auditService;
    private final VisitorService visitorService;
    private final CurrentUser currentUser;

    // ── Dashboard ──
    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<AdminDtos.DashboardMetrics> dashboard() {
        return ApiResponse.ok("Dashboard loaded", adminService.metrics());
    }

    @GetMapping("/analytics/revenue")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<AdminDtos.RevenueAnalytics> revenueAnalytics(@RequestParam(defaultValue = "30") int days) {
        return ApiResponse.ok("Revenue analytics", adminService.revenueAnalytics(days));
    }

    // ── Users ──
    @GetMapping("/users")
    public ApiResponse<PageResponse<UserDtos.UserSummary>> users(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) UserStatus status,
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.ok("Users loaded", userService.search(keyword, role, status, pageable));
    }

    @GetMapping("/users/{id}")
    public ApiResponse<UserDtos.AdminUserDetail> userDetail(@PathVariable UUID id) {
        return ApiResponse.ok("User detail", userService.adminDetail(id));
    }

    @PostMapping("/users")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<UserDtos.UserSummary> createUser(@Valid @RequestBody UserDtos.CreateUserRequest req) {
        return ApiResponse.ok("User created", userService.createByAdmin(req, currentUser.get()));
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<UserDtos.UserSummary> updateUser(@PathVariable UUID id,
            @Valid @RequestBody UserDtos.AdminUpdateUserRequest req) {
        return ApiResponse.ok("User updated", userService.updateByAdmin(id, req, currentUser.get()));
    }

    @PostMapping("/users/{id}/disable")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<Void> disableUser(@PathVariable UUID id) {
        userService.disable(id, currentUser.get());
        return ApiResponse.ok("User disabled");
    }

    @PostMapping("/users/{id}/unlock")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<Void> unlockUser(@PathVariable UUID id) {
        userService.unlockAccount(id, currentUser.get());
        return ApiResponse.ok("User unlocked");
    }

    @PostMapping("/users/{id}/reset-password")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> resetPassword(@PathVariable UUID id, @RequestBody AdminDtos.ResetPasswordRequest req) {
        userService.forceResetPassword(id, req.newPassword(), currentUser.get());
        return ApiResponse.ok("Password reset");
    }

    // ── Visitor Analytics ──
    @GetMapping("/analytics/visitors")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ApiResponse<Map<String,Object>> visitorAnalytics(@RequestParam(defaultValue = "30") int days) {
        return ApiResponse.ok("Visitor analytics", visitorService.summary(days));
    }

    // ── Audit ──
    @GetMapping("/audit-logs")
    public ApiResponse<PageResponse<AuditDtos.AuditSummary>> auditLogs(
            @RequestParam(required = false) String keyword,
            @PageableDefault(size = 50) Pageable pageable) {
        return ApiResponse.ok("Audit logs", auditService.search(keyword, pageable));
    }
}
