package com.tracegrid.controller;

import com.tracegrid.entity.Notification;
import com.tracegrid.entity.User;
import com.tracegrid.repository.NotificationRepository;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    public Map<String, List<Notification>> listNotifications(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<Notification> items = user.getRole() == User.Role.ADMIN
            ? notificationRepository.findAllByOrderByCreatedAtDesc()
            : notificationRepository.findByTargetUserIdOrTargetUserIdIsNullOrderByCreatedAtDesc(user.getId());
        return Map.of("notifications", items);
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public Map<String, Boolean> markRead(@PathVariable Long id, Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        Notification n = notificationRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Notification not found."));
        boolean isAdmin = user.getRole() == User.Role.ADMIN;
        if (!isAdmin && (n.getTargetUserId() == null || !n.getTargetUserId().equals(user.getId()))) {
            throw new SecurityException("You are not authorized to update this notification.");
        }
        n.setRead(true);
        notificationRepository.save(n);
        return Map.of("ok", true);
    }

    @PostMapping("/read-all")
    @Transactional
    public Map<String, Boolean> markAllRead(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<Notification> items = user.getRole() == User.Role.ADMIN
            ? notificationRepository.findAllByOrderByCreatedAtDesc()
            : notificationRepository.findByTargetUserIdOrTargetUserIdIsNullOrderByCreatedAtDesc(user.getId());
        items.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(items);
        return Map.of("ok", true);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, Boolean> deleteNotification(@PathVariable Long id, Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        Notification n = notificationRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Notification not found."));
        boolean isAdmin = user.getRole() == User.Role.ADMIN;
        if (!isAdmin && (n.getTargetUserId() == null || !n.getTargetUserId().equals(user.getId()))) {
            throw new SecurityException("You are not authorized to delete this notification.");
        }
        notificationRepository.delete(n);
        return Map.of("ok", true);
    }
}
