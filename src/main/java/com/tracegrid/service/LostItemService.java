package com.tracegrid.service;

import com.tracegrid.dto.ReportDtos.ItemRequest;
import com.tracegrid.entity.ActivityLog;
import com.tracegrid.entity.LostItem;
import com.tracegrid.entity.User;
import com.tracegrid.repository.ActivityLogRepository;
import com.tracegrid.repository.LostItemRepository;
import com.tracegrid.repository.SmartMatchRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LostItemService {

    private final LostItemRepository lostItemRepository;
    private final SmartMatchRepository matchRepository;
    private final ActivityLogRepository activityRepository;

    public LostItemService(
        LostItemRepository lostItemRepository,
        SmartMatchRepository matchRepository,
        ActivityLogRepository activityRepository
    ) {
        this.lostItemRepository = lostItemRepository;
        this.matchRepository = matchRepository;
        this.activityRepository = activityRepository;
    }

    public List<LostItem> getAllLostItems() {
        return lostItemRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<LostItem> searchLostItems(String query) {
        if (query == null || query.isBlank()) {
            return getAllLostItems();
        }
        String trimmed = query.trim();
        return lostItemRepository.findByTitleContainingIgnoreCaseOrLocationContainingIgnoreCase(trimmed, trimmed);
    }

    public List<LostItem> getLostItemsForUser(Long userId, String query) {
        List<LostItem> own = lostItemRepository.findByReporterIdOrderByCreatedAtDesc(userId);
        if (query == null || query.isBlank()) {
            return own;
        }
        String q = query.trim().toLowerCase();
        return own.stream()
            .filter(r -> r.getTitle().toLowerCase().contains(q)
                || r.getLocation().toLowerCase().contains(q)
                || r.getCategory().toLowerCase().contains(q))
            .toList();
    }

    public LostItem getLostItemById(Long id, User actor) {
        LostItem item = lostItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));
        boolean isOwner = item.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("Access denied: you can only view your own lost item reports.");
        }
        return item;
    }

    @Transactional
    public LostItem createLostItem(ItemRequest req, User reporter) {
        LostItem item = new LostItem();
        item.setTitle(req.title().trim());
        item.setDescription(req.description().trim());
        item.setCategory(req.category().trim());
        item.setLocation(req.location().trim());
        item.setBuilding(
            req.building() != null && !req.building().isBlank()
                ? req.building().trim()
                : req.location().split("-")[0].trim()
        );
        item.setDateLost(req.dateOccurred());
        item.setColorBrand(
            req.colorBrand() != null && !req.colorBrand().isBlank()
                ? req.colorBrand().trim()
                : "Unspecified"
        );
        item.setIdentifyingMarks(
            req.identifyingMarks() != null && !req.identifyingMarks().isBlank()
                ? req.identifyingMarks().trim()
                : "None listed"
        );
        item.setContactPreference(
            req.contactPreference() != null && !req.contactPreference().isBlank()
                ? req.contactPreference().trim()
                : reporter.getEmail()
        );
        item.setImageUrl(req.imageUrl());
        item.setStatus(LostItem.Status.PENDING);
        item.setVerificationStatus(
            reporter.getRole() == User.Role.ADMIN
                ? LostItem.VerificationStatus.VERIFIED
                : LostItem.VerificationStatus.PENDING_REVIEW
        );
        item.setReporter(reporter);
        item.setDemo(false);

        LostItem saved = lostItemRepository.save(item);

        ActivityLog log = new ActivityLog();
        log.setActorName(reporter.getName());
        log.setActorRole(reporter.getRole().name().toLowerCase());
        log.setAction("Submitted lost item report");
        log.setTargetTitle(saved.getTitle());
        log.setTargetType("lost");
        log.setDemo(false);
        activityRepository.save(log);

        return saved;
    }

    @Transactional
    public LostItem updateLostItem(Long id, ItemRequest req, User actor) {
        LostItem existing = lostItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));

        boolean isOwner = existing.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("You can only edit your own lost item reports.");
        }

        if (req.title() != null && !req.title().isBlank()) existing.setTitle(req.title().trim());
        if (req.description() != null && !req.description().isBlank()) existing.setDescription(req.description().trim());
        if (req.category() != null && !req.category().isBlank()) existing.setCategory(req.category().trim());
        if (req.location() != null && !req.location().isBlank()) existing.setLocation(req.location().trim());
        if (req.building() != null && !req.building().isBlank()) existing.setBuilding(req.building().trim());
        if (req.dateOccurred() != null) existing.setDateLost(req.dateOccurred());
        if (req.colorBrand() != null) existing.setColorBrand(req.colorBrand().trim());
        if (req.identifyingMarks() != null) existing.setIdentifyingMarks(req.identifyingMarks().trim());
        if (req.imageUrl() != null) existing.setImageUrl(req.imageUrl());
        if (actor.getRole() == User.Role.ADMIN && req.status() != null && !req.status().isBlank()) {
            existing.setStatus(LostItem.Status.valueOf(req.status().trim().toUpperCase()));
        }

        return lostItemRepository.save(existing);
    }

    @Transactional
    public LostItem attachImage(Long id, String imageUrl, User actor) {
        LostItem existing = lostItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));
        boolean isOwner = existing.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("Permission denied.");
        }
        existing.setImageUrl(imageUrl);
        return lostItemRepository.save(existing);
    }

    @Transactional
    public void deleteLostItem(Long id, User actor) {
        LostItem existing = lostItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));
        boolean isOwner = existing.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("You can only delete your own lost item reports.");
        }
        matchRepository.deleteByLostItemId(id);
        lostItemRepository.delete(existing);
    }
}
