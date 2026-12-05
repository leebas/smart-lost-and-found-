package com.tracegrid.repository;

import com.tracegrid.entity.LostItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LostItemRepository extends JpaRepository<LostItem, Long> {
    List<LostItem> findAllByOrderByCreatedAtDesc();
    List<LostItem> findByReporterIdOrderByCreatedAtDesc(Long userId);
    List<LostItem> findByStatusNotIn(List<LostItem.Status> excludedStatuses);
    List<LostItem> findByTitleContainingIgnoreCaseOrLocationContainingIgnoreCase(String title, String location);
    long countByStatus(LostItem.Status status);
    long countByDemoTrue();
    void deleteByDemoTrue();
}
