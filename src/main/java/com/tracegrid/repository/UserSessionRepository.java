package com.tracegrid.repository;

import com.tracegrid.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, String> {
    Optional<UserSession> findByTokenAndExpiresAtAfter(String token, LocalDateTime now);
    void deleteByUserId(Long userId);
}
