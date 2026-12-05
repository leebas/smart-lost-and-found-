package com.tracegrid.dto;

import com.tracegrid.entity.SmartMatch;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

public class MatchDtos {

    public record RunMatchRequest(Long lostItemId) {}

    public record MatchStatusRequest(@NotBlank String status) {}

    public record MatchConfirmRequest(String note) {}

    public record BreakdownDto(
        int nameScore,
        int descriptionScore,
        int categoryScore,
        int locationScore,
        int dateScore
    ) {}

    public record MatchResponse(
        Long id,
        Long lostItemId,
        Long foundItemId,
        int similarityScore,
        BreakdownDto breakdown,
        List<String> reasons,
        String summary,
        String status,
        String engineSource,
        boolean isDemo,
        boolean userConfirmationRequested,
        String userConfirmationNote,
        String requestedBy,
        LocalDateTime requestedAt,
        String reviewedBy,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt
    ) {
        public static MatchResponse from(SmartMatch m) {
            List<String> reasons = Arrays.stream(m.getReasonsText().split("\\|\\|"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();

            return new MatchResponse(
                m.getId(),
                m.getLostItem().getId(),
                m.getFoundItem().getId(),
                m.getSimilarityScore(),
                new BreakdownDto(
                    m.getNameScore(),
                    m.getDescriptionScore(),
                    m.getCategoryScore(),
                    m.getLocationScore(),
                    m.getDateScore()
                ),
                reasons,
                m.getMatchSummary(),
                m.getStatus().name().toLowerCase(),
                m.getEngineSource(),
                m.isDemo(),
                m.isUserConfirmationRequested(),
                m.getUserConfirmationNote(),
                m.getRequestedBy(),
                m.getRequestedAt(),
                m.getReviewedBy(),
                m.getReviewedAt(),
                m.getCreatedAt()
            );
        }

        public static MatchResponse sanitizedFrom(SmartMatch m) {
            List<String> sanitizedReasons = List.of(
                "Category alignment score: " + m.getCategoryScore() + "%",
                "Location proximity score: " + m.getLocationScore() + "% (" + m.getFoundItem().getBuilding() + ")",
                "Date proximity score: " + m.getDateScore() + "%",
                "Text & attribute signal: " + Math.round((m.getNameScore() + m.getDescriptionScore()) / 2.0) + "% (details masked)"
            );
            String sanitizedSummary = "Potential match (" + m.getSimilarityScore() + "% similarity) detected in "
                + m.getFoundItem().getBuilding() + ". Found item specifics are hidden; submit ownership details to claim.";

            return new MatchResponse(
                m.getId(),
                m.getLostItem().getId(),
                m.getFoundItem().getId(),
                m.getSimilarityScore(),
                new BreakdownDto(
                    m.getNameScore(),
                    m.getDescriptionScore(),
                    m.getCategoryScore(),
                    m.getLocationScore(),
                    m.getDateScore()
                ),
                sanitizedReasons,
                sanitizedSummary,
                m.getStatus().name().toLowerCase(),
                m.getEngineSource(),
                m.isDemo(),
                m.isUserConfirmationRequested(),
                m.getUserConfirmationNote(),
                m.getRequestedBy(),
                m.getRequestedAt(),
                m.getReviewedBy(),
                m.getReviewedAt(),
                m.getCreatedAt()
            );
        }
    }
}
