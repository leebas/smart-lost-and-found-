package com.tracegrid.service;

import com.tracegrid.dto.AnalyticsDtos.*;
import com.tracegrid.entity.*;
import com.tracegrid.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final LostItemRepository lostItemRepository;
    private final FoundItemRepository foundItemRepository;
    private final SmartMatchRepository matchRepository;
    private final ClaimRepository claimRepository;
    private final NotificationRepository notificationRepository;
    private final ActivityLogRepository activityRepository;
    private final CategoryRepository categoryRepository;

    public AdminService(
        UserRepository userRepository,
        UserSessionRepository sessionRepository,
        LostItemRepository lostItemRepository,
        FoundItemRepository foundItemRepository,
        SmartMatchRepository matchRepository,
        ClaimRepository claimRepository,
        NotificationRepository notificationRepository,
        ActivityLogRepository activityRepository,
        CategoryRepository categoryRepository
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.lostItemRepository = lostItemRepository;
        this.foundItemRepository = foundItemRepository;
        this.matchRepository = matchRepository;
        this.claimRepository = claimRepository;
        this.notificationRepository = notificationRepository;
        this.activityRepository = activityRepository;
        this.categoryRepository = categoryRepository;
    }

    public PublicSummaryDto getPublicSummary() {
        List<LostItem> lostItems = lostItemRepository.findAll();
        List<FoundItem> foundItems = foundItemRepository.findAll();
        List<SmartMatch> matches = matchRepository.findAll();

        long totalLost = lostItems.size();
        long totalFound = foundItems.size();
        long successfulMatches = matches.stream()
            .filter(m -> m.getStatus() == SmartMatch.MatchStatus.CONFIRMED
                || m.getStatus() == SmartMatch.MatchStatus.RESOLVED)
            .count();

        long pendingReports = lostItems.stream().filter(r -> r.getStatus() == LostItem.Status.PENDING).count()
            + foundItems.stream().filter(r -> r.getStatus() == FoundItem.Status.PENDING).count();

        long matchedOrResolved = lostItems.stream()
                .filter(r -> r.getStatus() == LostItem.Status.MATCHED || r.getStatus() == LostItem.Status.RESOLVED)
                .count()
            + foundItems.stream()
                .filter(r -> r.getStatus() == FoundItem.Status.MATCHED || r.getStatus() == FoundItem.Status.RESOLVED)
                .count();

        long totalReports = totalLost + totalFound;
        int recoveryRate = totalReports == 0 ? 0 : (int) Math.round((matchedOrResolved * 100.0) / totalReports);

        long demoCount = lostItems.stream().filter(LostItem::isDemo).count()
            + foundItems.stream().filter(FoundItem::isDemo).count();
        long userRecordCount = totalReports - demoCount;

        return new PublicSummaryDto(
            totalLost, totalFound, successfulMatches, pendingReports, recoveryRate, demoCount, userRecordCount
        );
    }

    public AnalyticsResponseDto getAnalytics(String originFilter) {
        List<LostItem> lostItems = lostItemRepository.findAll().stream()
            .filter(r -> filterOrigin(r.isDemo(), originFilter))
            .toList();
        List<FoundItem> foundItems = foundItemRepository.findAll().stream()
            .filter(r -> filterOrigin(r.isDemo(), originFilter))
            .toList();
        List<SmartMatch> matches = matchRepository.findAll().stream()
            .filter(m -> filterOrigin(m.isDemo(), originFilter))
            .toList();

        int avgSim = matches.isEmpty() ? 0 : (int) Math.round(
            matches.stream().mapToInt(SmartMatch::getSimilarityScore).average().orElse(0)
        );

        long totalReports = lostItems.size() + foundItems.size();
        long resolved = lostItems.stream()
                .filter(r -> r.getStatus() == LostItem.Status.MATCHED || r.getStatus() == LostItem.Status.RESOLVED)
                .count()
            + foundItems.stream()
                .filter(r -> r.getStatus() == FoundItem.Status.MATCHED || r.getStatus() == FoundItem.Status.RESOLVED)
                .count();
        int recoveryRate = totalReports == 0 ? 0 : (int) Math.round((resolved * 100.0) / totalReports);

        Map<String, long[]> catMap = new LinkedHashMap<>();
        Map<String, long[]> bldMap = new LinkedHashMap<>();

        for (LostItem r : lostItems) {
            catMap.computeIfAbsent(r.getCategory(), k -> new long[2])[0]++;
            bldMap.computeIfAbsent(r.getBuilding(), k -> new long[2])[0]++;
        }
        for (FoundItem r : foundItems) {
            catMap.computeIfAbsent(r.getCategory(), k -> new long[2])[1]++;
            bldMap.computeIfAbsent(r.getBuilding(), k -> new long[2])[1]++;
        }

        List<CategoryStatDto> categories = catMap.entrySet().stream()
            .map(e -> new CategoryStatDto(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[0] + e.getValue()[1]))
            .sorted((a, b) -> Long.compare(b.total(), a.total()))
            .toList();

        List<BuildingStatDto> buildings = bldMap.entrySet().stream()
            .map(e -> new BuildingStatDto(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[0] + e.getValue()[1]))
            .sorted((a, b) -> Long.compare(b.total(), a.total()))
            .toList();

        return new AnalyticsResponseDto(
            totalReports, matches.size(), avgSim, recoveryRate, categories, buildings
        );
    }

    public List<User> listAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public User updateUserRole(Long userId, String rawRole, User admin) {
        if (userId.equals(admin.getId()) && !"admin".equalsIgnoreCase(rawRole)) {
            throw new IllegalArgumentException("You cannot demote your own active admin session.");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found."));
        User.Role nextRole = "admin".equalsIgnoreCase(rawRole) ? User.Role.ADMIN : User.Role.USER;
        user.setRole(nextRole);

        logAdminAction(admin.getName(), "Updated user role to " + nextRole.name().toLowerCase(), user.getEmail(), "user", user.isDemo());
        return userRepository.save(user);
    }

    @Transactional
    public User updateUserStatus(Long userId, boolean active, User admin) {
        if (userId.equals(admin.getId()) && !active) {
            throw new IllegalArgumentException("You cannot deactivate your own active admin account.");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found."));
        user.setActive(active);
        if (!active) {
            sessionRepository.deleteByUserId(user.getId());
        }

        logAdminAction(admin.getName(), active ? "Activated user account" : "Deactivated user account", user.getEmail(), "user", user.isDemo());
        return userRepository.save(user);
    }

    @Transactional
    public LostItem verifyLostReport(Long id, String rawStatus, String reason, User admin) {
        LostItem item = lostItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));
        LostItem.VerificationStatus status = LostItem.VerificationStatus.valueOf(rawStatus.trim().toUpperCase());
        item.setVerificationStatus(status);
        item.setVerifiedBy(admin.getName());
        item.setVerifiedAt(LocalDateTime.now());
        item.setRejectionReason(status == LostItem.VerificationStatus.REJECTED ? reason : null);

        notifyVerification(item.getReporter().getId(), item.getId(), item.getTitle(), status.name(), reason, item.isDemo());
        logAdminAction(admin.getName(), "Marked lost report as " + status.name().toLowerCase(), item.getTitle(), "lost", item.isDemo());
        return lostItemRepository.save(item);
    }

    @Transactional
    public FoundItem verifyFoundReport(Long id, String rawStatus, String reason, User admin) {
        FoundItem item = foundItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));
        FoundItem.VerificationStatus status = FoundItem.VerificationStatus.valueOf(rawStatus.trim().toUpperCase());
        item.setVerificationStatus(status);
        item.setVerifiedBy(admin.getName());
        item.setVerifiedAt(LocalDateTime.now());
        item.setRejectionReason(status == FoundItem.VerificationStatus.REJECTED ? reason : null);

        notifyVerification(item.getReporter().getId(), item.getId(), item.getTitle(), status.name(), reason, item.isDemo());
        logAdminAction(admin.getName(), "Marked found report as " + status.name().toLowerCase(), item.getTitle(), "found", item.isDemo());
        return foundItemRepository.save(item);
    }

    @Transactional
    public LostItem updateLostStatus(Long id, String rawStatus, User admin) {
        LostItem item = lostItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));
        LostItem.Status status = LostItem.Status.valueOf(rawStatus.trim().toUpperCase());
        item.setStatus(status);
        logAdminAction(admin.getName(), "Updated lost report status to " + status.name().toLowerCase(), item.getTitle(), "lost", item.isDemo());
        return lostItemRepository.save(item);
    }

    @Transactional
    public FoundItem updateFoundStatus(Long id, String rawStatus, User admin) {
        FoundItem item = foundItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));
        FoundItem.Status status = FoundItem.Status.valueOf(rawStatus.trim().toUpperCase());
        item.setStatus(status);
        logAdminAction(admin.getName(), "Updated found report status to " + status.name().toLowerCase(), item.getTitle(), "found", item.isDemo());
        return foundItemRepository.save(item);
    }

    public List<Category> listCategories() {
        return categoryRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public Category createCategory(String name, String description, User admin) {
        if (categoryRepository.findByNameIgnoreCase(name.trim()).isPresent()) {
            throw new IllegalArgumentException("Category with this name already exists.");
        }
        Category cat = new Category();
        cat.setName(name.trim());
        cat.setDescription(description != null ? description.trim() : "");
        cat.setActive(true);
        cat.setDemo(false);
        Category saved = categoryRepository.save(cat);
        logAdminAction(admin.getName(), "Created item category", saved.getName(), "category", false);
        return saved;
    }

    @Transactional
    public Category updateCategory(Long id, String name, String description, Boolean active, User admin) {
        Category cat = categoryRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Category not found."));
        if (name != null && !name.isBlank()) cat.setName(name.trim());
        if (description != null) cat.setDescription(description.trim());
        if (active != null) cat.setActive(active);
        Category saved = categoryRepository.save(cat);
        logAdminAction(admin.getName(), "Updated item category", saved.getName(), "category", saved.isDemo());
        return saved;
    }

    @Transactional
    public void deleteCategory(Long id, User admin) {
        Category cat = categoryRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Category not found."));
        categoryRepository.delete(cat);
        logAdminAction(admin.getName(), "Deleted item category", cat.getName(), "category", cat.isDemo());
    }

    @Transactional
    public void clearDemoData(Long currentUserId) {
        claimRepository.deleteByDemoTrue();
        matchRepository.deleteByDemoTrue();
        notificationRepository.deleteByDemoTrue();
        activityRepository.deleteByDemoTrue();
        lostItemRepository.deleteByDemoTrue();
        foundItemRepository.deleteByDemoTrue();
        userRepository.deleteByDemoTrueAndIdNot(currentUserId);
    }

    private void notifyVerification(Long userId, Long reportId, String title, String status, String reason, boolean isDemo) {
        Notification notif = new Notification();
        notif.setTargetUserId(userId);
        notif.setTitle("Report Verification Update: " + title);
        notif.setMessage(
            "VERIFIED".equals(status)
                ? "Your report has been verified by an administrator and is active for matching."
                : "Your report was rejected by an administrator." + (reason != null && !reason.isBlank() ? " Reason: " + reason : "")
        );
        notif.setCategory("ADMIN_REVIEW");
        notif.setRelatedReportId(reportId);
        notif.setDemo(isDemo);
        notificationRepository.save(notif);
    }

    private void logAdminAction(String actor, String action, String targetTitle, String targetType, boolean isDemo) {
        ActivityLog log = new ActivityLog();
        log.setActorName(actor);
        log.setActorRole("admin");
        log.setAction(action);
        log.setTargetTitle(targetTitle);
        log.setTargetType(targetType);
        log.setDemo(isDemo);
        activityRepository.save(log);
    }

    private boolean filterOrigin(boolean isDemo, String origin) {
        if ("user".equalsIgnoreCase(origin)) return !isDemo;
        if ("demo".equalsIgnoreCase(origin)) return isDemo;
        return true;
    }
}
