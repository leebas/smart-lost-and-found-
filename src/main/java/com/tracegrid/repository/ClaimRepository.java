package com.tracegrid.repository;

import com.tracegrid.entity.Claim;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClaimRepository extends JpaRepository<Claim, Long> {
    List<Claim> findAllByOrderByCreatedAtDesc();
    List<Claim> findByClaimantIdOrderByCreatedAtDesc(Long claimantId);
    boolean existsByFoundItemIdAndClaimantIdAndStatus(
        Long foundItemId,
        Long claimantId,
        Claim.ClaimStatus status
    );
    void deleteByFoundItemId(Long foundItemId);
    void deleteByDemoTrue();
}
