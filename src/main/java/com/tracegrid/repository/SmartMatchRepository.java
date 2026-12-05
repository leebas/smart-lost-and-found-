package com.tracegrid.repository;

import com.tracegrid.entity.FoundItem;
import com.tracegrid.entity.LostItem;
import com.tracegrid.entity.SmartMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SmartMatchRepository extends JpaRepository<SmartMatch, Long> {
    List<SmartMatch> findAllByOrderBySimilarityScoreDescCreatedAtDesc();
    Optional<SmartMatch> findByLostItemAndFoundItem(LostItem lostItem, FoundItem foundItem);
    void deleteByLostItemId(Long lostItemId);
    void deleteByFoundItemId(Long foundItemId);
    void deleteByDemoTrue();
}
