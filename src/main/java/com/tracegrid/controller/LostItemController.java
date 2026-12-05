package com.tracegrid.controller;

import com.tracegrid.dto.ReportDtos.ItemRequest;
import com.tracegrid.dto.ReportDtos.ItemResponse;
import com.tracegrid.entity.LostItem;
import com.tracegrid.entity.User;
import com.tracegrid.service.FileStorageService;
import com.tracegrid.service.LostItemService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lost-items")
public class LostItemController {

    private final LostItemService lostItemService;
    private final FileStorageService fileStorageService;

    public LostItemController(
        LostItemService lostItemService,
        FileStorageService fileStorageService
    ) {
        this.lostItemService = lostItemService;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public Map<String, List<ItemResponse>> listLostItems(
        @RequestParam(required = false) String q,
        Authentication authentication
    ) {
        User actor = (User) authentication.getPrincipal();
        List<LostItem> source = actor.getRole() == User.Role.ADMIN
            ? lostItemService.searchLostItems(q)
            : lostItemService.getLostItemsForUser(actor.getId(), q);
        List<ItemResponse> items = source.stream()
            .map(ItemResponse::fromLost)
            .toList();
        return Map.of("items", items);
    }

    @GetMapping("/{id}")
    public Map<String, ItemResponse> getLostItem(
        @PathVariable Long id,
        Authentication authentication
    ) {
        User actor = (User) authentication.getPrincipal();
        LostItem item = lostItemService.getLostItemById(id, actor);
        return Map.of("item", ItemResponse.fromLost(item));
    }

    @PostMapping
    public Map<String, ItemResponse> reportLostItem(
        @Valid @RequestBody ItemRequest request,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        LostItem created = lostItemService.createLostItem(request, user);
        return Map.of("item", ItemResponse.fromLost(created));
    }

    @PutMapping("/{id}")
    public Map<String, ItemResponse> updateLostItem(
        @PathVariable Long id,
        @RequestBody ItemRequest request,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        LostItem updated = lostItemService.updateLostItem(id, request, user);
        return Map.of("item", ItemResponse.fromLost(updated));
    }

    @PostMapping("/{id}/image")
    public Map<String, ItemResponse> uploadLostItemImage(
        @PathVariable Long id,
        @RequestParam("file") MultipartFile file,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        String imageUrl = fileStorageService.storeImage(file);
        LostItem updated = lostItemService.attachImage(id, imageUrl, user);
        return Map.of("item", ItemResponse.fromLost(updated));
    }

    @DeleteMapping("/{id}")
    public Map<String, Boolean> deleteLostItem(
        @PathVariable Long id,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        lostItemService.deleteLostItem(id, user);
        return Map.of("ok", true);
    }
}
