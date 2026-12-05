package com.tracegrid.controller;

import com.tracegrid.dto.ReportDtos.ItemRequest;
import com.tracegrid.dto.ReportDtos.ItemResponse;
import com.tracegrid.entity.FoundItem;
import com.tracegrid.entity.User;
import com.tracegrid.service.FileStorageService;
import com.tracegrid.service.FoundItemService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/found-items")
public class FoundItemController {

    private final FoundItemService foundItemService;
    private final FileStorageService fileStorageService;

    public FoundItemController(
        FoundItemService foundItemService,
        FileStorageService fileStorageService
    ) {
        this.foundItemService = foundItemService;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public Map<String, List<ItemResponse>> listFoundItems(
        @RequestParam(required = false) String q,
        Authentication authentication
    ) {
        User actor = (User) authentication.getPrincipal();
        boolean isAdmin = actor.getRole() == User.Role.ADMIN;

        List<ItemResponse> items = foundItemService.searchFoundItems(q).stream()
            .filter(item -> isAdmin
                || item.getReporter().getId().equals(actor.getId())
                || item.getVerificationStatus() != FoundItem.VerificationStatus.REJECTED)
            .map(item -> (isAdmin || item.getReporter().getId().equals(actor.getId()))
                ? ItemResponse.fromFound(item)
                : ItemResponse.maskedFound(item))
            .toList();
        return Map.of("items", items);
    }

    @GetMapping("/{id}")
    public Map<String, ItemResponse> getFoundItem(
        @PathVariable Long id,
        Authentication authentication
    ) {
        User actor = (User) authentication.getPrincipal();
        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        FoundItem item = foundItemService.getFoundItemById(id);
        boolean isOwner = item.getReporter().getId().equals(actor.getId());
        if (!isAdmin && !isOwner && item.getVerificationStatus() == FoundItem.VerificationStatus.REJECTED) {
            throw new SecurityException("This item report is not accessible.");
        }
        return Map.of("item", (isAdmin || isOwner) ? ItemResponse.fromFound(item) : ItemResponse.maskedFound(item));
    }

    @PostMapping
    public Map<String, ItemResponse> reportFoundItem(
        @Valid @RequestBody ItemRequest request,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        FoundItem created = foundItemService.createFoundItem(request, user);
        return Map.of("item", ItemResponse.fromFound(created));
    }

    @PutMapping("/{id}")
    public Map<String, ItemResponse> updateFoundItem(
        @PathVariable Long id,
        @RequestBody ItemRequest request,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        FoundItem updated = foundItemService.updateFoundItem(id, request, user);
        return Map.of("item", ItemResponse.fromFound(updated));
    }

    @PostMapping("/{id}/image")
    public Map<String, ItemResponse> uploadFoundItemImage(
        @PathVariable Long id,
        @RequestParam("file") MultipartFile file,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        String imageUrl = fileStorageService.storeImage(file);
        FoundItem updated = foundItemService.attachImage(id, imageUrl, user);
        return Map.of("item", ItemResponse.fromFound(updated));
    }

    @DeleteMapping("/{id}")
    public Map<String, Boolean> deleteFoundItem(
        @PathVariable Long id,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        foundItemService.deleteFoundItem(id, user);
        return Map.of("ok", true);
    }
}
