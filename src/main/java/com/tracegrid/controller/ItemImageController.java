package com.tracegrid.controller;

import com.tracegrid.entity.FoundItem;
import com.tracegrid.entity.LostItem;
import com.tracegrid.entity.User;
import com.tracegrid.repository.FoundItemRepository;
import com.tracegrid.repository.LostItemRepository;
import com.tracegrid.service.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Files;

@RestController
@RequestMapping("/api/items")
public class ItemImageController {

    private final LostItemRepository lostItemRepository;
    private final FoundItemRepository foundItemRepository;
    private final FileStorageService fileStorageService;

    public ItemImageController(
        LostItemRepository lostItemRepository,
        FoundItemRepository foundItemRepository,
        FileStorageService fileStorageService
    ) {
        this.lostItemRepository = lostItemRepository;
        this.foundItemRepository = foundItemRepository;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping("/{type}/{id}/image")
    public ResponseEntity<Resource> getProtectedItemImage(
        @PathVariable String type,
        @PathVariable Long id,
        Authentication authentication
    ) throws IOException {
        User viewer = (User) authentication.getPrincipal();
        boolean isAdmin = viewer.getRole() == User.Role.ADMIN;

        String imageRef;
        Long ownerId;

        if ("lost".equalsIgnoreCase(type)) {
            LostItem item = lostItemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Lost item report not found."));
            ownerId = item.getReporter().getId();
            imageRef = item.getImageUrl();
        } else if ("found".equalsIgnoreCase(type)) {
            FoundItem item = foundItemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Found item report not found."));
            ownerId = item.getReporter().getId();
            imageRef = item.getImageUrl();
        } else {
            throw new IllegalArgumentException("Invalid item type.");
        }

        if (!isAdmin && !ownerId.equals(viewer.getId())) {
            throw new SecurityException("You are not authorized to access this private item image.");
        }

        Resource resource = fileStorageService.loadProtectedImage(imageRef);
        String contentType = Files.probeContentType(resource.getFile().toPath());
        MediaType mediaType = contentType != null ? MediaType.parseMediaType(contentType) : MediaType.APPLICATION_OCTET_STREAM;

        return ResponseEntity.ok()
            .contentType(mediaType)
            .body(resource);
    }
}
