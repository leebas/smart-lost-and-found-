package com.tracegrid.repository;

import com.tracegrid.entity.FoundItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FoundItemRepository extends JpaRepository<FoundItem, Long> {
    List<FoundItem> findAllByOrderByCreatedAtDesc();
    List<FoundItem> findByReporterIdOrderByCreatedAtDesc(Long userId);
    List<FoundItem> findByStatusNotIn(List<FoundItem.Status> excludedStatuses);
    List<FoundItem> findByTitleContainingIgnoreCaseOrLocationContainingIgnoreCase(String title, String location);
    long countByStatus(FoundItem.Status status);
    long countByDemoTrue();
    void deleteByDemoTrue();
}
