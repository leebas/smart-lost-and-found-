package com.tracegrid.dto;

import com.tracegrid.entity.Claim;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public class ClaimDtos {

    public record CreateClaimRequest(
        @NotNull Long foundReportId,
        Long lostReportId,
        Long matchId,
        @NotBlank String proofColorBrand,
        @NotBlank String proofIdentifyingMarks,
        @NotBlank String proofDescription,
        String proofLocationDetails
    ) {}

    public record VerifyClaimRequest(
        @NotBlank String status,
        String adminNotes
    ) {}

    public record ClaimResponse(
        Long id,
        Long foundReportId,
        Long lostReportId,
        Long matchId,
        Long claimantUserId,
        String claimantName,
        String claimantEmail,
        String proofColorBrand,
        String proofIdentifyingMarks,
        String proofDescription,
        String proofLocationDetails,
        String status,
        String adminNotes,
        String reviewedBy,
        LocalDateTime reviewedAt,
        boolean isDemo,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
    ) {
        public static ClaimResponse from(Claim c) {
            return new ClaimResponse(
                c.getId(),
                c.getFoundItem().getId(),
                c.getLostItem() != null ? c.getLostItem().getId() : null,
                c.getMatch() != null ? c.getMatch().getId() : null,
                c.getClaimant().getId(),
                c.getClaimant().getName(),
                c.getClaimant().getEmail(),
                c.getProofColorBrand(),
                c.getProofIdentifyingMarks(),
                c.getProofDescription(),
                c.getProofLocationDetails(),
                c.getStatus().name().toLowerCase(),
                c.getAdminNotes(),
                c.getReviewedBy(),
                c.getReviewedAt(),
                c.isDemo(),
                c.getCreatedAt(),
                c.getUpdatedAt()
            );
        }
    }
}
