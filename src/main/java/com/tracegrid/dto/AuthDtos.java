package com.tracegrid.dto;

import com.tracegrid.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public class AuthDtos {

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password,
        String portalType
    ) {}

    public record RegisterRequest(
        @NotBlank String name,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6) String password,
        String department
    ) {}

    public record UpdateProfileRequest(
        String name,
        String department,
        @Size(min = 6) String password
    ) {}

    public record UserDto(
        Long id,
        String name,
        String email,
        String role,
        boolean active,
        String department,
        String avatarInitials,
        boolean isDemo,
        LocalDateTime createdAt
    ) {
        public static UserDto from(User u) {
            return new UserDto(
                u.getId(),
                u.getName(),
                u.getEmail(),
                u.getRole().name().toLowerCase(),
                u.isActive(),
                u.getDepartment(),
                u.getAvatarInitials(),
                u.isDemo(),
                u.getCreatedAt()
            );
        }
    }

    public record AuthResponse(String token, UserDto user) {}

    public record RoleUpdateRequest(@NotBlank String role) {}

    public record StatusUpdateRequest(boolean active) {}
}
