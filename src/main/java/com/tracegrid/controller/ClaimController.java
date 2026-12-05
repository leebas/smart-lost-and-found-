package com.tracegrid.controller;

import com.tracegrid.dto.ClaimDtos.*;
import com.tracegrid.entity.Claim;
import com.tracegrid.entity.User;
import com.tracegrid.service.ClaimService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping("/api/claims")
    public Map<String, List<ClaimResponse>> listClaims(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<ClaimResponse> claims = claimService.listClaimsForUser(user).stream()
            .map(ClaimResponse::from)
            .toList();
        return Map.of("claims", claims);
    }

    @PostMapping("/api/claims")
    public Map<String, ClaimResponse> submitClaim(
        @Valid @RequestBody CreateClaimRequest request,
        Authentication authentication
    ) {
        User claimant = (User) authentication.getPrincipal();
        Claim created = claimService.submitClaim(request, claimant);
        return Map.of("claim", ClaimResponse.from(created));
    }

    @PatchMapping("/api/admin/claims/{id}/verify")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, ClaimResponse> verifyClaim(
        @PathVariable Long id,
        @Valid @RequestBody VerifyClaimRequest request,
        Authentication authentication
    ) {
        User admin = (User) authentication.getPrincipal();
        Claim updated = claimService.verifyClaim(id, request.status(), request.adminNotes(), admin);
        return Map.of("claim", ClaimResponse.from(updated));
    }
}
