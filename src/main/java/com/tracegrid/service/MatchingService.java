package com.tracegrid.service;

import com.tracegrid.entity.*;
import com.tracegrid.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class MatchingService {

    private static final Set<String> STOP_WORDS = Set.of(
        "a", "an", "and", "the", "with", "in", "on", "at", "near", "for", "of",
        "to", "from", "by", "is", "was", "are", "it", "my", "this", "that", "left", "found", "lost"
    );

    private final LostItemRepository lostItemRepository;
    private final FoundItemRepository foundItemRepository;
    private final SmartMatchRepository matchRepository;
    private final NotificationRepository notificationRepository;
    private final ActivityLogRepository activityRepository;

    public MatchingService(
        LostItemRepository lostItemRepository,
        FoundItemRepository foundItemRepository,
        SmartMatchRepository matchRepository,
        NotificationRepository notificationRepository,
        ActivityLogRepository activityRepository
    ) {
        this.lostItemRepository = lostItemRepository;
        this.foundItemRepository = foundItemRepository;
        this.matchRepository = matchRepository;
        this.notificationRepository = notificationRepository;
        this.activityRepository = activityRepository;
    }

    @Transactional
    public List<SmartMatch> runMatching(Long lostItemId, User actor) {
        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        List<LostItem> lostItems;
        if (lostItemId != null) {
            LostItem single = lostItemRepository.findById(lostItemId)
                .orElseThrow(() -> new IllegalArgumentException("Lost item not found."));
            if (!isAdmin && !single.getReporter().getId().equals(actor.getId())) {
                throw new SecurityException("You can only run matching against your own lost item reports.");
            }
            lostItems = List.of(single);
        } else if (isAdmin) {
            lostItems = lostItemRepository.findByStatusNotIn(
                List.of(LostItem.Status.RESOLVED, LostItem.Status.ARCHIVED)
            );
        } else {
            lostItems = lostItemRepository.findByReporterIdOrderByCreatedAtDesc(actor.getId()).stream()
                .filter(l -> l.getStatus() != LostItem.Status.RESOLVED && l.getStatus() != LostItem.Status.ARCHIVED)
                .toList();
        }

        List<FoundItem> activeFoundItems = foundItemRepository.findByStatusNotIn(
            List.of(FoundItem.Status.RESOLVED, FoundItem.Status.ARCHIVED)
        );

        List<SmartMatch> processed = new ArrayList<>();

        for (LostItem lost : lostItems) {
            if (lost.getVerificationStatus() == LostItem.VerificationStatus.REJECTED) {
                continue;
            }
            for (FoundItem found : activeFoundItems) {
                if (found.getVerificationStatus() == FoundItem.VerificationStatus.REJECTED) {
                    continue;
                }
                MatchEvaluation eval = evaluatePair(lost, found);
                if (eval.similarityScore() < 40) {
                    continue;
                }

                SmartMatch match = matchRepository
                    .findByLostItemAndFoundItem(lost, found)
                    .orElseGet(SmartMatch::new);

                match.setLostItem(lost);
                match.setFoundItem(found);
                match.setSimilarityScore(eval.similarityScore());
                match.setNameScore(eval.nameScore());
                match.setDescriptionScore(eval.descriptionScore());
                match.setCategoryScore(eval.categoryScore());
                match.setLocationScore(eval.locationScore());
                match.setDateScore(eval.dateScore());
                match.setReasonsText(String.join("||", eval.reasons()));
                match.setMatchSummary(eval.summary());
                match.setEngineSource("JAVA_SIMILARITY_ENGINE");
                match.setDemo(lost.isDemo() && found.isDemo());

                if (match.getStatus() == null) {
                    match.setStatus(SmartMatch.MatchStatus.POTENTIAL);
                }

                SmartMatch saved = matchRepository.save(match);
                processed.add(saved);

                if (eval.similarityScore() >= 65
                    && saved.getStatus() == SmartMatch.MatchStatus.POTENTIAL
                    && !saved.isDemo()) {
                    Notification notif = new Notification();
                    notif.setTargetUserId(lost.getReporter().getId());
                    notif.setTitle("Possible Match Found (" + eval.similarityScore() + "%): " + lost.getTitle());
                    notif.setMessage("A potential custody item match (" + eval.similarityScore() + "% similarity) was detected in "
                        + found.getBuilding() + ". Submit ownership details to verify.");
                    notif.setCategory("MATCH_FOUND");
                    notif.setRelatedMatchId(saved.getId());
                    notif.setRelatedReportId(lost.getId());
                    notif.setDemo(false);
                    notificationRepository.save(notif);
                }
            }
        }

        ActivityLog log = new ActivityLog();
        log.setActorName(actor.getName());
        log.setActorRole(actor.getRole().name().toLowerCase());
        log.setAction("Ran Java matching algorithm (" + processed.size() + " candidate pairs)");
        log.setTargetTitle(lostItemId != null ? "Lost Item #" + lostItemId : "Active Lost & Found Records");
        log.setTargetType("match");
        log.setDemo(false);
        activityRepository.save(log);

        return processed;
    }

    @Transactional
    public SmartMatch requestConfirmation(Long matchId, String note, User actor) {
        SmartMatch match = matchRepository.findById(matchId)
            .orElseThrow(() -> new IllegalArgumentException("Match record not found."));

        boolean isLostOwner = match.getLostItem().getReporter().getId().equals(actor.getId());
        boolean isFoundOwner = match.getFoundItem().getReporter().getId().equals(actor.getId());
        if (actor.getRole() != User.Role.ADMIN && !isLostOwner && !isFoundOwner) {
            throw new SecurityException("You can only request confirmation for matches involving your own items.");
        }

        if (match.getStatus() != SmartMatch.MatchStatus.POTENTIAL) {
            throw new IllegalArgumentException("Confirmation requests are only allowed on potential matches.");
        }

        match.setUserConfirmationRequested(true);
        match.setUserConfirmationNote(
            note != null && !note.isBlank()
                ? note.trim()
                : "User confirmed item details and requested administrator handover approval."
        );
        match.setRequestedBy(actor.getName());
        match.setRequestedAt(LocalDateTime.now());

        ActivityLog log = new ActivityLog();
        log.setActorName(actor.getName());
        log.setActorRole(actor.getRole().name().toLowerCase());
        log.setAction("Sent match confirmation request");
        log.setTargetTitle(match.getLostItem().getTitle());
        log.setTargetType("match");
        log.setDemo(match.isDemo());
        activityRepository.save(log);

        return matchRepository.save(match);
    }

    @Transactional
    public SmartMatch updateMatchStatus(Long matchId, String rawStatus, User reviewer) {
        if (reviewer.getRole() != User.Role.ADMIN) {
            throw new SecurityException("Administrator permissions required to approve, reject, or resolve matches.");
        }

        SmartMatch match = matchRepository.findById(matchId)
            .orElseThrow(() -> new IllegalArgumentException("Match record not found."));

        SmartMatch.MatchStatus nextStatus = SmartMatch.MatchStatus.valueOf(rawStatus.trim().toUpperCase());
        match.setStatus(nextStatus);
        match.setReviewedBy(reviewer.getName());
        match.setReviewedAt(LocalDateTime.now());

        if (nextStatus == SmartMatch.MatchStatus.CONFIRMED) {
            match.getLostItem().setStatus(LostItem.Status.MATCHED);
            match.getFoundItem().setStatus(FoundItem.Status.MATCHED);
            lostItemRepository.save(match.getLostItem());
            foundItemRepository.save(match.getFoundItem());
        } else if (nextStatus == SmartMatch.MatchStatus.RESOLVED) {
            match.getLostItem().setStatus(LostItem.Status.RESOLVED);
            match.getFoundItem().setStatus(FoundItem.Status.RESOLVED);
            lostItemRepository.save(match.getLostItem());
            foundItemRepository.save(match.getFoundItem());
        }

        Notification notif = new Notification();
        notif.setTargetUserId(match.getLostItem().getReporter().getId());
        notif.setTitle("Match Status Updated: " + match.getLostItem().getTitle());
        notif.setMessage("Administrator " + reviewer.getName() + " marked the " + match.getSimilarityScore() + "% match as " + nextStatus.name().toLowerCase() + ".");
        notif.setCategory("STATUS_UPDATE");
        notif.setRelatedMatchId(match.getId());
        notif.setRelatedReportId(match.getLostItem().getId());
        notif.setDemo(match.isDemo());
        notificationRepository.save(notif);

        ActivityLog log = new ActivityLog();
        log.setActorName(reviewer.getName());
        log.setActorRole("admin");
        log.setAction("Admin marked match as " + nextStatus.name().toLowerCase());
        log.setTargetTitle(match.getLostItem().getTitle());
        log.setTargetType("match");
        log.setDemo(match.isDemo());
        activityRepository.save(log);

        return matchRepository.save(match);
    }

    /**
     * Java Multi-Factor Similarity Algorithm:
     * 1. Item Name & Brand (Jaccard + Levenshtein Fuzzy Similarity) -> 28%
     * 2. Description & Identifying Marks (Cosine Token Similarity) -> 30%
     * 3. Category Match -> 16%
     * 4. Location Proximity -> 16%
     * 5. Date Difference -> 10%
     */
    public MatchEvaluation evaluatePair(LostItem lost, FoundItem found) {
        int nameScore = computeTextSimilarity(
            lost.getTitle() + " " + safe(lost.getColorBrand()),
            found.getTitle() + " " + safe(found.getColorBrand())
        );

        int descriptionScore = computeTextSimilarity(
            lost.getDescription() + " " + safe(lost.getIdentifyingMarks()),
            found.getDescription() + " " + safe(found.getIdentifyingMarks())
        );

        int categoryScore = computeCategoryScore(lost.getCategory(), found.getCategory());
        int locationScore = computeLocationScore(lost, found);
        int dateScore = computeDateScore(lost, found);

        int weighted = (int) Math.round(
            nameScore * 0.28 +
            descriptionScore * 0.30 +
            categoryScore * 0.16 +
            locationScore * 0.16 +
            dateScore * 0.10
        );
        int finalScore = Math.max(0, Math.min(100, weighted));

        List<String> reasons = buildReasons(lost, found, nameScore, descriptionScore, categoryScore, locationScore, dateScore);
        String summary = buildSummary(lost, found, finalScore, categoryScore, locationScore);

        return new MatchEvaluation(
            finalScore, nameScore, descriptionScore, categoryScore, locationScore, dateScore, reasons, summary
        );
    }

    private int computeTextSimilarity(String a, String b) {
        List<String> tokensA = tokenize(a);
        List<String> tokensB = tokenize(b);
        if (tokensA.isEmpty() || tokensB.isEmpty()) return 0;

        Set<String> setA = new HashSet<>(tokensA);
        Set<String> setB = new HashSet<>(tokensB);

        int fuzzyMatches = 0;
        for (String ta : setA) {
            for (String tb : setB) {
                if (ta.equals(tb) || (ta.length() >= 4 && tb.length() >= 4 && levenshtein(ta, tb) <= 1)) {
                    fuzzyMatches++;
                    break;
                }
            }
        }

        double union = setA.size() + setB.size() - fuzzyMatches;
        double jaccard = union > 0 ? (fuzzyMatches / union) : 0.0;
        double cosine = cosineSimilarity(tokensA, tokensB);
        return (int) Math.min(100, Math.round((jaccard * 0.45 + cosine * 0.55) * 125));
    }

    private double cosineSimilarity(List<String> a, List<String> b) {
        Map<String, Integer> freqA = new HashMap<>();
        Map<String, Integer> freqB = new HashMap<>();
        for (String t : a) freqA.merge(t, 1, Integer::sum);
        for (String t : b) freqB.merge(t, 1, Integer::sum);

        Set<String> vocab = new HashSet<>(freqA.keySet());
        vocab.addAll(freqB.keySet());

        double dot = 0, normA = 0, normB = 0;
        for (String w : vocab) {
            int va = freqA.getOrDefault(w, 0);
            int vb = freqB.getOrDefault(w, 0);
            dot += va * vb;
            normA += va * va;
            normB += vb * vb;
        }
        return (normA == 0 || normB == 0) ? 0.0 : dot / (Math.sqrt(normA) * Math.sqrt(normB));
    }

    private int computeCategoryScore(String catA, String catB) {
        if (catA == null || catB == null) return 20;
        if (catA.equalsIgnoreCase(catB)) return 100;
        if ((catA.contains("Electronics") && catB.contains("Academic")) ||
            (catB.contains("Electronics") && catA.contains("Academic"))) {
            return 55;
        }
        return 15;
    }

    private int computeLocationScore(LostItem lost, FoundItem found) {
        if (lost.getBuilding().equalsIgnoreCase(found.getBuilding())) {
            int detailSim = computeTextSimilarity(lost.getLocation(), found.getLocation());
            return Math.max(82, Math.min(100, 75 + detailSim / 4));
        }
        return computeTextSimilarity(lost.getLocation(), found.getLocation());
    }

    private int computeDateScore(LostItem lost, FoundItem found) {
        long daysDiff = ChronoUnit.DAYS.between(lost.getDateLost(), found.getDateFound());
        if (daysDiff == 0) return 100;
        if (daysDiff > 0 && daysDiff <= 2) return 92;
        if (daysDiff > 2 && daysDiff <= 7) return 78;
        if (daysDiff < 0 && daysDiff >= -1) return 65;
        long abs = Math.abs(daysDiff);
        return (int) Math.max(10, 80 - abs * 6);
    }

    private List<String> buildReasons(
        LostItem lost,
        FoundItem found,
        int nameScore,
        int descScore,
        int catScore,
        int locScore,
        int dateScore
    ) {
        List<String> reasons = new ArrayList<>();
        if (catScore == 100) {
            reasons.add("Same category: " + lost.getCategory());
        }
        if (nameScore >= 55) {
            reasons.add("Item name and color/brand keywords match (" + nameScore + "%)");
        }
        if (descScore >= 45) {
            reasons.add("Description and identifying marks share common words (" + descScore + "%)");
        }
        if (locScore >= 80) {
            reasons.add("Both items were reported in the same building (" + lost.getBuilding() + ")");
        }
        if (dateScore >= 85) {
            reasons.add("Dates are close together (" + lost.getDateLost() + " and " + found.getDateFound() + ")");
        }
        if (reasons.isEmpty()) {
            reasons.add("Partial word overlap found across item details");
        }
        return reasons;
    }

    private String buildSummary(LostItem lost, FoundItem found, int score, int catScore, int locScore) {
        if (score >= 85 && catScore == 100 && locScore >= 80) {
            return "Strong match (" + score + "%) for " + lost.getCategory() + " item in " + lost.getBuilding() + ".";
        }
        if (score >= 65) {
            return "Good candidate match (" + score + "%) between '" + lost.getTitle() + "' and '" + found.getTitle() + "'.";
        }
        return "Moderate similarity (" + score + "%); please review item details manually.";
    }

    private List<String> tokenize(String text) {
        if (text == null) return List.of();
        String[] raw = text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").split("\\s+");
        List<String> tokens = new ArrayList<>();
        for (String w : raw) {
            if (w.length() >= 2 && !STOP_WORDS.contains(w)) {
                tokens.add(w);
            }
        }
        return tokens;
    }

    private int levenshtein(String s1, String s2) {
        int[] prev = new int[s2.length() + 1];
        for (int j = 0; j <= s2.length(); j++) prev[j] = j;
        for (int i = 1; i <= s1.length(); i++) {
            int[] curr = new int[s2.length() + 1];
            curr[0] = i;
            for (int j = 1; j <= s2.length(); j++) {
                int cost = s1.charAt(i - 1) == s2.charAt(j - 1) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            prev = curr;
        }
        return prev[s2.length()];
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }

    public record MatchEvaluation(
        int similarityScore,
        int nameScore,
        int descriptionScore,
        int categoryScore,
        int locationScore,
        int dateScore,
        List<String> reasons,
        String summary
    ) {}
}
