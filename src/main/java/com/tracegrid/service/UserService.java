package com.tracegrid.service;

import com.tracegrid.dto.AuthDtos.*;
import com.tracegrid.entity.ActivityLog;
import com.tracegrid.entity.User;
import com.tracegrid.entity.UserSession;
import com.tracegrid.repository.ActivityLogRepository;
import com.tracegrid.repository.UserRepository;
import com.tracegrid.repository.UserSessionRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final ActivityLogRepository activityRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
        UserRepository userRepository,
        UserSessionRepository sessionRepository,
        ActivityLogRepository activityRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.activityRepository = activityRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        // Public registration always creates a standard USER account
        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(User.Role.USER);
        user.setActive(true);
        user.setDepartment(
            req.department() != null && !req.department().isBlank()
                ? req.department().trim()
                : "Computer Science"
        );
        user.setAvatarInitials(computeInitials(req.name()));
        user.setDemo(false);

        User saved = userRepository.save(user);

        ActivityLog log = new ActivityLog();
        log.setActorName(saved.getName());
        log.setActorRole(saved.getRole().name().toLowerCase());
        log.setAction("Registered new user account");
        log.setTargetTitle(saved.getRole().name() + " - " + saved.getDepartment());
        log.setTargetType("user");
        log.setDemo(false);
        activityRepository.save(log);

        String token = createSession(saved);
        return new AuthResponse(token, UserDto.from(saved));
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
            .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password.");
        }

        if (!user.isActive()) {
            throw new SecurityException("This account has been deactivated by an administrator.");
        }

        if ("admin".equalsIgnoreCase(req.portalType()) && user.getRole() != User.Role.ADMIN) {
            throw new SecurityException("This account does not have Administrator permissions. Please use User Login.");
        }

        if ("user".equalsIgnoreCase(req.portalType()) && user.getRole() == User.Role.ADMIN) {
            throw new SecurityException("Administrator accounts must sign in using the Admin Login portal.");
        }

        String token = createSession(user);
        return new AuthResponse(token, UserDto.from(user));
    }

    @Transactional
    public User updateProfile(User currentUser, UpdateProfileRequest req) {
        User user = userRepository.findById(currentUser.getId())
            .orElseThrow(() -> new IllegalArgumentException("User account not found."));

        if (req.name() != null && !req.name().isBlank()) {
            user.setName(req.name().trim());
            user.setAvatarInitials(computeInitials(req.name()));
        }
        if (req.department() != null && !req.department().isBlank()) {
            user.setDepartment(req.department().trim());
        }
        if (req.password() != null && !req.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(req.password()));
        }
        return userRepository.save(user);
    }

    public Optional<User> authenticateToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        return sessionRepository.findByTokenAndExpiresAtAfter(token, LocalDateTime.now())
            .map(UserSession::getUser);
    }

    @Transactional
    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            sessionRepository.deleteById(token);
        }
    }

    private String createSession(User user) {
        UserSession session = new UserSession();
        session.setToken(UUID.randomUUID().toString().replace("-", ""));
        session.setUser(user);
        session.setCreatedAt(LocalDateTime.now());
        session.setExpiresAt(LocalDateTime.now().plusDays(7));
        sessionRepository.save(session);
        return session.getToken();
    }

    public static String computeInitials(String name) {
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 0 || parts[0].isEmpty()) return "LF";
        if (parts.length == 1) {
            return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        }
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
}
