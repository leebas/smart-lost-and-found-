package com.tracegrid.controller;

import com.tracegrid.dto.AuthDtos.*;
import com.tracegrid.entity.User;
import com.tracegrid.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return userService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request);
    }

    @GetMapping("/me")
    public Map<String, UserDto> currentUser(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        return Map.of("user", UserDto.from(user));
    }

    @PatchMapping("/profile")
    public Map<String, UserDto> updateProfile(
        @Valid @RequestBody UpdateProfileRequest request,
        Authentication authentication
    ) {
        User currentUser = (User) authentication.getPrincipal();
        User updated = userService.updateProfile(currentUser, request);
        return Map.of("user", UserDto.from(updated));
    }

    @PostMapping("/logout")
    public Map<String, Boolean> logout(Authentication authentication) {
        if (authentication != null && authentication.getCredentials() instanceof String token) {
            userService.logout(token);
        }
        return Map.of("ok", true);
    }
}
