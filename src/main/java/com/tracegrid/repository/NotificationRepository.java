package com.tracegrid.repository;

import com.tracegrid.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findAllByOrderByCreatedAtDesc();
    List<Notification> findByTargetUserIdOrTargetUserIdIsNullOrderByCreatedAtDesc(Long userId);
    void deleteByDemoTrue();
}
