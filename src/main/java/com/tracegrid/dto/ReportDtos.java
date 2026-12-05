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
        LocalDateTime createdAt,
        LocalDateTime updatedAt
    ) {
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
                r.getImageUrl(),
                r.getStatus().name().toLowerCase(),
                r.getVerificationStatus().name().toLowerCase(),
                r.getVerifiedBy(),
                r.getVerifiedAt(),
                r.getRejectionReason(),
                r.getReporter().getId(),
                r.getReporter().getName(),
                r.getReporter().getEmail(),
                r.isDemo(),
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
                r.getImageUrl(),
                r.getStatus().name().toLowerCase(),
                r.getVerificationStatus().name().toLowerCase(),
                r.getVerifiedBy(),
                r.getVerifiedAt(),
                r.getRejectionReason(),
                r.getReporter().getId(),
                r.getReporter().getName(),
                r.getReporter().getEmail(),
                r.isDemo(),
                r.getCreatedAt(),
                r.getUpdatedAt()
            );
        }
    }
}
