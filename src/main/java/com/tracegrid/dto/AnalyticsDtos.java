package com.tracegrid.dto;

import java.util.List;

public class AnalyticsDtos {

    public record PublicSummaryDto(
        long totalLost,
        long totalFound,
        long successfulMatches,
        long pendingReports,
        int recoveryRate,
        long demoCount,
        long userRecordCount
    ) {}

    public record CategoryStatDto(String category, long lost, long found, long total) {}

    public record BuildingStatDto(String building, long lost, long found, long total) {}

    public record AnalyticsResponseDto(
        long totalReports,
        long totalMatches,
        int avgSimilarityScore,
        int recoveryRate,
        List<CategoryStatDto> categories,
        List<BuildingStatDto> buildings
    ) {}
}
