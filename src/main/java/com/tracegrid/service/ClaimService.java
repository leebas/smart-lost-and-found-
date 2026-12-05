package com.tracegrid.service;

import com.tracegrid.dto.ClaimDtos.CreateClaimRequest;
import com.tracegrid.entity.*;
import com.tracegrid.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ClaimService {

    private final ClaimRepository claimRepository;
    private final FoundItemRepository foundItemRepository;
    private final LostItemRepository lostItemRepository;
    private final SmartMatchRepository matchRepository;
    private final NotificationRepository notificationRepository;
    private final ActivityLogRepository activityRepository;
    private final UserRepository userRepository;

    public ClaimService(
        ClaimRepository claimRepository,
        FoundItemRepository foundItemRepository,
        LostItemRepository lostItemRepository,
        SmartMatchRepository matchRepository,
        NotificationRepository notificationRepository,
        ActivityLogRepository activityRepository,
        UserRepository userRepository
    ) {
        this.claimRepository = claimRepository;
        this.foundItemRepository = foundItemRepository;
        this.lostItemRepository = lostItemRepository;
        this.matchRepository = matchRepository;
        this.notificationRepository = notificationRepository;
        this.activityRepository = activityRepository;
        this.userRepository = userRepository;
    }

    public List<Claim> listClaimsForUser(User actor) {
        if (actor.getRole() == User.Role.ADMIN) {
            return claimRepository.findAllByOrderByCreatedAtDesc();
        }
        return claimRepository.findByClaimantIdOrderByCreatedAtDesc(actor.getId());
    }

    @Transactional
    public Claim submitClaim(CreateClaimRequest req, User claimant) {
        FoundItem found = foundItemRepository.findById(req.foundReportId())
            .orElseThrow(() -> new IllegalArgumentException("Target found item report was not found."));

        if (found.getVerificationStatus() == FoundItem.VerificationStatus.REJECTED
            || found.getStatus() == FoundItem.Status.RESOLVED) {
            throw new IllegalArgumentException("This found item is no longer open for claims.");
        }

        if (found.getReporter().getId().equals(claimant.getId()) && claimant.getRole() != User.Role.ADMIN) {
            throw new IllegalArgumentException("You cannot claim a found report that you submitted yourself.");
        }

        if (claimRepository.existsByFoundItemIdAndClaimantIdAndStatus(
            found.getId(), claimant.getId(), Claim.ClaimStatus.PENDING)) {
            throw new IllegalArgumentException("You already have a pending claim for this found item.");
        }

        LostItem lost = null;
        if (req.lostReportId() != null) {
            lost = lostItemRepository.findById(req.lostReportId())
                .orElseThrow(() -> new IllegalArgumentException("Linked lost item report not found."));
            if (!lost.getReporter().getId().equals(claimant.getId()) && claimant.getRole() != User.Role.ADMIN) {
                throw new SecurityException("You can only link your own lost item report to a claim.");
            }
        }

        SmartMatch match = null;
        if (req.matchId() != null) {
            match = matchRepository.findById(req.matchId())
                .orElseThrow(() -> new IllegalArgumentException("Linked match record not found."));
            match.setUserConfirmationRequested(true);
            match.setUserConfirmationNote(req.proofColorBrand().trim() + " — " + req.proofIdentifyingMarks().trim());
            match.setRequestedBy(claimant.getName());
            match.setRequestedAt(LocalDateTime.now());
            matchRepository.save(match);
        }

        Claim claim = new Claim();
        claim.setFoundItem(found);
        claim.setLostItem(lost);
        claim.setMatch(match);
        claim.setClaimant(claimant);
        claim.setProofColorBrand(req.proofColorBrand().trim());
        claim.setProofIdentifyingMarks(req.proofIdentifyingMarks().trim());
        claim.setProofDescription(req.proofDescription().trim());
        claim.setProofLocationDetails(req.proofLocationDetails() != null ? req.proofLocationDetails().trim() : null);
        claim.setStatus(Claim.ClaimStatus.PENDING);
        claim.setDemo(found.isDemo() && claimant.isDemo());

        Claim saved = claimRepository.save(claim);

        for (User admin : userRepository.findAll()) {
            if (admin.getRole() == User.Role.ADMIN && admin.isActive()) {
                Notification notif = new Notification();
                notif.setTargetUserId(admin.getId());
                notif.setTitle("New Ownership Claim (#" + saved.getId() + ")");
                notif.setMessage(claimant.getName() + " submitted ownership proof for a found " + found.getCategory() + " item in " + found.getBuilding() + ".");
                notif.setCategory("ADMIN_REVIEW");
                notif.setRelatedReportId(found.getId());
                notif.setDemo(saved.isDemo());
                notificationRepository.save(notif);
            }
        }

        ActivityLog log = new ActivityLog();
        log.setActorName(claimant.getName());
        log.setActorRole(claimant.getRole().name().toLowerCase());
        log.setAction("Submitted ownership claim");
        log.setTargetTitle(found.getCategory() + " item (" + found.getBuilding() + ")");
        log.setTargetType("claim");
        log.setDemo(saved.isDemo());
        activityRepository.save(log);

        return saved;
    }

    @Transactional
    public Claim verifyClaim(Long claimId, String rawStatus, String adminNotes, User admin) {
        if (admin.getRole() != User.Role.ADMIN) {
            throw new SecurityException("Administrator permissions required to verify claims.");
        }

        Claim claim = claimRepository.findById(claimId)
            .orElseThrow(() -> new IllegalArgumentException("Claim record not found."));

        Claim.ClaimStatus nextStatus = Claim.ClaimStatus.valueOf(rawStatus.trim().toUpperCase());
        if (nextStatus == Claim.ClaimStatus.PENDING) {
            throw new IllegalArgumentException("Claim decision must be approved or rejected.");
        }

        claim.setStatus(nextStatus);
        claim.setReviewedBy(admin.getName());
        claim.setReviewedAt(LocalDateTime.now());
        claim.setAdminNotes(
            adminNotes != null && !adminNotes.isBlank()
                ? adminNotes.trim()
                : (nextStatus == Claim.ClaimStatus.APPROVED
                    ? "Ownership proof matched custody item. Ready for collection at Campus Security Desk."
                    : "Submitted details did not match the custody item record.")
        );

        if (nextStatus == Claim.ClaimStatus.APPROVED) {
            FoundItem found = claim.getFoundItem();
            found.setStatus(FoundItem.Status.MATCHED);
            foundItemRepository.save(found);

            if (claim.getLostItem() != null) {
                LostItem lost = claim.getLostItem();
                lost.setStatus(LostItem.Status.MATCHED);
                lostItemRepository.save(lost);
            }
            if (claim.getMatch() != null) {
                SmartMatch m = claim.getMatch();
                m.setStatus(SmartMatch.MatchStatus.CONFIRMED);
                m.setReviewedBy(admin.getName());
                m.setReviewedAt(LocalDateTime.now());
                matchRepository.save(m);
            }
        }

        Notification notif = new Notification();
        notif.setTargetUserId(claim.getClaimant().getId());
        notif.setTitle(
            nextStatus == Claim.ClaimStatus.APPROVED
                ? "Ownership Claim Approved"
                : "Ownership Claim Rejected"
        );
        notif.setMessage(admin.getName() + " marked your claim as " + nextStatus.name().toLowerCase() + ". " + claim.getAdminNotes());
        notif.setCategory("CLAIM_UPDATE");
        notif.setRelatedReportId(claim.getLostItem() != null ? claim.getLostItem().getId() : claim.getFoundItem().getId());
        notif.setDemo(claim.isDemo());
        notificationRepository.save(notif);

        ActivityLog log = new ActivityLog();
        log.setActorName(admin.getName());
        log.setActorRole("admin");
        log.setAction(nextStatus == Claim.ClaimStatus.APPROVED ? "Approved ownership claim" : "Rejected ownership claim");
        log.setTargetTitle(claim.getClaimant().getName() + " -> " + claim.getFoundItem().getTitle());
        log.setTargetType("claim");
        log.setDemo(claim.isDemo());
        activityRepository.save(log);

        return claimRepository.save(claim);
    }
}
