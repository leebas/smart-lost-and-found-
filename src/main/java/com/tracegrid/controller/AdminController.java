package com.tracegrid.controller;

import com.tracegrid.config.DataSeeder;
import com.tracegrid.dto.AnalyticsDtos.*;
import com.tracegrid.dto.AuthDtos.*;
import com.tracegrid.dto.ReportDtos.ItemResponse;
import com.tracegrid.dto.ReportDtos.VerifyReportRequest;
import com.tracegrid.entity.ActivityLog;
import com.tracegrid.entity.Category;
import com.tracegrid.entity.User;
import com.tracegrid.repository.ActivityLogRepository;
import com.tracegrid.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class AdminController {

    private final AdminService adminService;
    private final ActivityLogRepository activityRepository;
    private final DataSeeder dataSeeder;

    public AdminController(
        AdminService adminService,
        ActivityLogRepository activityRepository,
        DataSeeder dataSeeder
    ) {
        this.adminService = adminService;
        this.activityRepository = activityRepository;
        this.dataSeeder = dataSeeder;
    }

    @GetMapping("/api/public/summary")
    public PublicSummaryDto publicSummary() {
        return adminService.getPublicSummary();
    }

    @GetMapping("/api/categories")
    public Map<String, List<Category>> listCategories() {
        return Map.of("categories", adminService.listCategories());
    }

    @GetMapping("/api/analytics")
    @PreAuthorize("hasRole('ADMIN')")
    public AnalyticsResponseDto analytics(@RequestParam(defaultValue = "all") String origin) {
        return adminService.getAnalytics(origin);
    }

    @GetMapping("/api/activities")
    public Map<String, List<ActivityLog>> activities(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<ActivityLog> all = activityRepository.findTop50ByOrderByCreatedAtDesc();
        if (currentUser.getRole() == User.Role.ADMIN) {
            return Map.of("activities", all);
        }
        List<ActivityLog> own = all.stream()
            .filter(a -> a.getActorName().equalsIgnoreCase(currentUser.getName()))
            .toList();
        return Map.of("activities", own);
    }

    @GetMapping("/api/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, List<UserDto>> listUsers() {
        List<UserDto> users = adminService.listAllUsers().stream()
            .map(UserDto::from)
            .toList();
        return Map.of("users", users);
    }

    @PatchMapping("/api/admin/users/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, UserDto> updateUserRole(
        @PathVariable Long id,
        @Valid @RequestBody RoleUpdateRequest request,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        User updated = adminService.updateUserRole(id, request.role(), admin);
        return Map.of("user", UserDto.from(updated));
    }

    @PatchMapping("/api/admin/users/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, UserDto> updateUserStatus(
        @PathVariable Long id,
        @RequestBody StatusUpdateRequest request,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        User updated = adminService.updateUserStatus(id, request.active(), admin);
        return Map.of("user", UserDto.from(updated));
    }

    @PatchMapping("/api/admin/reports/{type}/{id}/verify")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, ItemResponse> verifyReport(
        @PathVariable String type,
        @PathVariable Long id,
        @Valid @RequestBody VerifyReportRequest request,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        if ("lost".equalsIgnoreCase(type)) {
            return Map.of("report", ItemResponse.fromLost(
                adminService.verifyLostReport(id, request.verificationStatus(), request.rejectionReason(), admin)
            ));
        }
        return Map.of("report", ItemResponse.fromFound(
            adminService.verifyFoundReport(id, request.verificationStatus(), request.rejectionReason(), admin)
        ));
    }

    @PatchMapping("/api/admin/reports/{type}/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, ItemResponse> updateReportStatus(
        @PathVariable String type,
        @PathVariable Long id,
        @RequestBody Map<String, String> body,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        String status = body.getOrDefault("status", "pending");
        if ("lost".equalsIgnoreCase(type)) {
            return Map.of("report", ItemResponse.fromLost(
                adminService.updateLostStatus(id, status, admin)
            ));
        }
        return Map.of("report", ItemResponse.fromFound(
            adminService.updateFoundStatus(id, status, admin)
        ));
    }

    @PostMapping("/api/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Category> createCategory(
        @RequestBody Map<String, String> body,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        Category created = adminService.createCategory(
            body.getOrDefault("name", ""),
            body.getOrDefault("description", ""),
            admin
        );
        return Map.of("category", created);
    }

    @PatchMapping("/api/admin/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Category> updateCategory(
        @PathVariable Long id,
        @RequestBody Map<String, Object> body,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        String name = body.get("name") instanceof String s ? s : null;
        String description = body.get("description") instanceof String s ? s : null;
        Boolean active = body.get("active") instanceof Boolean b ? b : null;
        return Map.of("category", adminService.updateCategory(id, name, description, active, admin));
    }

    @DeleteMapping("/api/admin/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Boolean> deleteCategory(
        @PathVariable Long id,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        adminService.deleteCategory(id, admin);
        return Map.of("ok", true);
    }

    @PostMapping("/api/admin/demo/clear")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Boolean> clearDemo(Authentication authentication) {
        User admin = (User) authentication.getPrincipal();
        adminService.clearDemoData(admin.getId());
        return Map.of("ok", true);
    }

    @PostMapping("/api/admin/demo/restore")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Boolean> restoreDemo() {
        dataSeeder.seedDemoDataset();
        return Map.of("ok", true);
    }
}
