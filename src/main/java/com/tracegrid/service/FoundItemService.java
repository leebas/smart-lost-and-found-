package com.tracegrid.service;

import com.tracegrid.dto.ReportDtos.ItemRequest;
import com.tracegrid.entity.ActivityLog;
import com.tracegrid.entity.FoundItem;
import com.tracegrid.entity.User;
import com.tracegrid.repository.ActivityLogRepository;
import com.tracegrid.repository.ClaimRepository;
import com.tracegrid.repository.FoundItemRepository;
import com.tracegrid.repository.SmartMatchRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FoundItemService {

    private final FoundItemRepository foundItemRepository;
    private final SmartMatchRepository matchRepository;
    private final ClaimRepository claimRepository;
    private final ActivityLogRepository activityRepository;

    public FoundItemService(
        FoundItemRepository foundItemRepository,
        SmartMatchRepository matchRepository,
        ClaimRepository claimRepository,
        ActivityLogRepository activityRepository
    ) {
        this.foundItemRepository = foundItemRepository;
        this.matchRepository = matchRepository;
        this.claimRepository = claimRepository;
        this.activityRepository = activityRepository;
    }

    public List<FoundItem> getAllFoundItems() {
        return foundItemRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<FoundItem> searchFoundItems(String query) {
        if (query == null || query.isBlank()) {
            return getAllFoundItems();
        }
        String trimmed = query.trim();
        return foundItemRepository.findByTitleContainingIgnoreCaseOrLocationContainingIgnoreCase(trimmed, trimmed);
    }

    public FoundItem getFoundItemById(Long id) {
        return foundItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));
    }

    @Transactional
    public FoundItem createFoundItem(ItemRequest req, User reporter) {
        FoundItem item = new FoundItem();
        item.setTitle(req.title().trim());
        item.setDescription(req.description().trim());
        item.setCategory(req.category().trim());
        item.setLocation(req.location().trim());
        item.setBuilding(
            req.building() != null && !req.building().isBlank()
                ? req.building().trim()
                : req.location().split("-")[0].trim()
        );
        item.setDateFound(req.dateOccurred());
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
        item.setStatus(FoundItem.Status.PENDING);
        item.setVerificationStatus(
            reporter.getRole() == User.Role.ADMIN
                ? FoundItem.VerificationStatus.VERIFIED
                : FoundItem.VerificationStatus.PENDING_REVIEW
        );
        item.setReporter(reporter);
        item.setDemo(false);

        FoundItem saved = foundItemRepository.save(item);

        ActivityLog log = new ActivityLog();
        log.setActorName(reporter.getName());
        log.setActorRole(reporter.getRole().name().toLowerCase());
        log.setAction("Submitted found item report");
        log.setTargetTitle(saved.getTitle());
        log.setTargetType("found");
        log.setDemo(false);
        activityRepository.save(log);

        return saved;
    }

    @Transactional
    public FoundItem updateFoundItem(Long id, ItemRequest req, User actor) {
        FoundItem existing = foundItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));

        boolean isOwner = existing.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("You can only edit your own found item reports.");
        }

        if (req.title() != null && !req.title().isBlank()) existing.setTitle(req.title().trim());
        if (req.description() != null && !req.description().isBlank()) existing.setDescription(req.description().trim());
        if (req.category() != null && !req.category().isBlank()) existing.setCategory(req.category().trim());
        if (req.location() != null && !req.location().isBlank()) existing.setLocation(req.location().trim());
        if (req.building() != null && !req.building().isBlank()) existing.setBuilding(req.building().trim());
        if (req.dateOccurred() != null) existing.setDateFound(req.dateOccurred());
        if (req.colorBrand() != null) existing.setColorBrand(req.colorBrand().trim());
        if (req.identifyingMarks() != null) existing.setIdentifyingMarks(req.identifyingMarks().trim());
        if (req.imageUrl() != null) existing.setImageUrl(req.imageUrl());
        if (actor.getRole() == User.Role.ADMIN && req.status() != null && !req.status().isBlank()) {
            existing.setStatus(FoundItem.Status.valueOf(req.status().trim().toUpperCase()));
        }

        return foundItemRepository.save(existing);
    }

    @Transactional
    public FoundItem attachImage(Long id, String imageUrl, User actor) {
        FoundItem existing = foundItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));
        boolean isOwner = existing.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("Permission denied.");
        }
        existing.setImageUrl(imageUrl);
        return foundItemRepository.save(existing);
    }

    @Transactional
    public void deleteFoundItem(Long id, User actor) {
        FoundItem existing = foundItemRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));
        boolean isOwner = existing.getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isOwner) {
            throw new SecurityException("You can only delete your own found item reports.");
        }
        claimRepository.deleteByFoundItemId(id);
        matchRepository.deleteByFoundItemId(id);
        foundItemRepository.delete(existing);
    }
}
