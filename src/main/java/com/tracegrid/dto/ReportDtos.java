package com.tracegrid.dto;

import com.tracegrid.entity.FoundItem;
import com.tracegrid.entity.LostItem;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class ReportDtos {

    public record ItemRequest(
        @NotBlank String title,
        @NotBlank String description,
        @NotBlank String category,
        @NotBlank String location,
        String building,
        @NotNull LocalDate dateOccurred,
        String colorBrand,
        String identifyingMarks,
        String contactPreference,
        String imageUrl,
        String status
    ) {}

    public record VerifyReportRequest(
        @NotBlank String verificationStatus,
        String rejectionReason
    ) {}

    public record ItemResponse(
        Long id,
        String type,
        String title,
        String description,
        String category,
        String location,
        String building,
        LocalDate dateOccurred,
        String colorBrand,
        String identifyingMarks,
        String contactPreference,
        String imageUrl,
        String status,
        String verificationStatus,
        String verifiedBy,
        LocalDateTime verifiedAt,
        String rejectionReason,
        Long userId,
        String reporterName,
        String reporterEmail,
        boolean isDemo,
        boolean isMasked,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
    ) {
        private static String toProtectedImageUrl(String type, Long id, String rawImageUrl) {
            if (rawImageUrl == null || rawImageUrl.isBlank()) {
                return null;
            }
            if (rawImageUrl.startsWith("/uploads/")) {
                return "/api/items/" + type + "/" + id + "/image";
            }
            return rawImageUrl;
        }

        public static ItemResponse fromLost(LostItem r) {
            return new ItemResponse(
                r.getId(),
                "lost",
                r.getTitle(),
                r.getDescription(),
                r.getCategory(),
                r.getLocation(),
                r.getBuilding(),
                r.getDateLost(),
                r.getColorBrand(),
                r.getIdentifyingMarks(),
                r.getContactPreference(),
                toProtectedImageUrl("lost", r.getId(), r.getImageUrl()),
                r.getStatus().name().toLowerCase(),
                r.getVerificationStatus().name().toLowerCase(),
                r.getVerifiedBy(),
                r.getVerifiedAt(),
                r.getRejectionReason(),
                r.getReporter().getId(),
                r.getReporter().getName(),
                r.getReporter().getEmail(),
                r.isDemo(),
                false,
                r.getCreatedAt(),
                r.getUpdatedAt()
            );
        }

        public static ItemResponse fromFound(FoundItem r) {
            return new ItemResponse(
                r.getId(),
                "found",
                r.getTitle(),
                r.getDescription(),
                r.getCategory(),
                r.getLocation(),
                r.getBuilding(),
                r.getDateFound(),
                r.getColorBrand(),
                r.getIdentifyingMarks(),
                r.getContactPreference(),
                toProtectedImageUrl("found", r.getId(), r.getImageUrl()),
                r.getStatus().name().toLowerCase(),
                r.getVerificationStatus().name().toLowerCase(),
                r.getVerifiedBy(),
                r.getVerifiedAt(),
                r.getRejectionReason(),
                r.getReporter().getId(),
                r.getReporter().getName(),
                r.getReporter().getEmail(),
                r.isDemo(),
                false,
                r.getCreatedAt(),
                r.getUpdatedAt()
            );
        }

        public static ItemResponse maskedFound(FoundItem r) {
            return new ItemResponse(
                r.getId(),
                "found",
                "Found " + r.getCategory() + " Item",
                "Protected item details hidden until ownership claim verification.",
                r.getCategory(),
                r.getBuilding() + " (Exact room hidden)",
                r.getBuilding(),
                r.getDateFound(),
                "Hidden — submit claim proof",
                "Hidden — submit claim proof",
                "Campus Security Verification Desk",
                null,
                r.getStatus().name().toLowerCase(),
                r.getVerificationStatus().name().toLowerCase(),
                null,
                null,
                null,
                r.getReporter().getId(),
                "Verified Finder",
                "protected",
                r.isDemo(),
                true,
                r.getCreatedAt(),
                r.getUpdatedAt()
            );
        }
    }
}
