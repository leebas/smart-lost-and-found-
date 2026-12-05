package com.tracegrid.controller;

import com.tracegrid.dto.MatchDtos.MatchConfirmRequest;
import com.tracegrid.dto.MatchDtos.MatchResponse;
import com.tracegrid.dto.MatchDtos.MatchStatusRequest;
import com.tracegrid.dto.MatchDtos.RunMatchRequest;
import com.tracegrid.entity.SmartMatch;
import com.tracegrid.entity.User;
import com.tracegrid.repository.SmartMatchRepository;
import com.tracegrid.service.MatchingService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matches")
public class MatchingController {

    private final SmartMatchRepository matchRepository;
    private final MatchingService matchingService;

    public MatchingController(
        SmartMatchRepository matchRepository,
        MatchingService matchingService
    ) {
        this.matchRepository = matchRepository;
        this.matchingService = matchingService;
    }

    @GetMapping
    public Map<String, List<MatchResponse>> listMatches(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        boolean isAdmin = currentUser.getRole() == User.Role.ADMIN;

        List<MatchResponse> list = matchRepository.findAllByOrderBySimilarityScoreDescCreatedAtDesc()
            .stream()
            .filter(m -> isAdmin
                || m.getLostItem().getReporter().getId().equals(currentUser.getId())
                || m.getFoundItem().getReporter().getId().equals(currentUser.getId()))
            .map(m -> isAdmin ? MatchResponse.from(m) : MatchResponse.sanitizedFrom(m))
            .toList();
        return Map.of("matches", list);
    }

    @PostMapping("/run")
    public Map<String, Object> runMatching(
        @RequestBody(required = false) RunMatchRequest request,
        Authentication authentication
    ) {
        User actor = (User) authentication.getPrincipal();
        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        Long lostItemId = request != null ? request.lostItemId() : null;

        List<MatchResponse> newlyEvaluated = matchingService.runMatching(lostItemId, actor)
            .stream()
            .map(m -> isAdmin ? MatchResponse.from(m) : MatchResponse.sanitizedFrom(m))
            .toList();

        List<MatchResponse> all = matchRepository.findAllByOrderBySimilarityScoreDescCreatedAtDesc()
            .stream()
            .filter(m -> isAdmin
                || m.getLostItem().getReporter().getId().equals(actor.getId())
                || m.getFoundItem().getReporter().getId().equals(actor.getId()))
            .map(m -> isAdmin ? MatchResponse.from(m) : MatchResponse.sanitizedFrom(m))
            .toList();
        return Map.of("matches", all, "newlyEvaluated", newlyEvaluated);
    }

    @PostMapping("/{id}/request-confirm")
    public Map<String, MatchResponse> requestConfirmation(
        @PathVariable Long id,
        @RequestBody(required = false) MatchConfirmRequest request,
        Authentication authentication
    ) {
        User actor = (User) authentication.getPrincipal();
        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        String note = request != null ? request.note() : null;
        SmartMatch updated = matchingService.requestConfirmation(id, note, actor);
        return Map.of("match", isAdmin ? MatchResponse.from(updated) : MatchResponse.sanitizedFrom(updated));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, MatchResponse> updateStatus(
        @PathVariable Long id,
        @Valid @RequestBody MatchStatusRequest request,
        Authentication authentication
    ) {
        User reviewer = (User) authentication.getPrincipal();
        SmartMatch updated = matchingService.updateMatchStatus(id, request.status(), reviewer);
        return Map.of("match", MatchResponse.from(updated));
    }
}
