package com.tracegrid.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private final Path uploadRoot;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadRoot);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize upload directory.", ex);
        }
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded image file is empty.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "item.jpg";
        String ext = "jpg";
        int dotIdx = originalName.lastIndexOf('.');
        if (dotIdx >= 0 && dotIdx < originalName.length() - 1) {
            ext = originalName.substring(dotIdx + 1).toLowerCase();
        }
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Only JPG, PNG, WEBP, or GIF images are allowed.");
        }

        String filename = UUID.randomUUID() + "." + ext;
        Path target = this.uploadRoot.resolve(filename).normalize();
        if (!target.startsWith(this.uploadRoot)) {
            throw new SecurityException("Invalid upload file path.");
        }

        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return "/uploads/" + filename;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded image.", ex);
        }
    }

    public Resource loadProtectedImage(String imageRef) {
        if (imageRef == null || imageRef.isBlank()) {
            throw new IllegalArgumentException("No image attached to this item report.");
        }
        String rawName = imageRef.startsWith("/uploads/")
            ? imageRef.substring("/uploads/".length())
            : imageRef;
        if (rawName.contains("/") || rawName.contains("\\") || rawName.contains("..")) {
            throw new SecurityException("Invalid protected image path.");
        }
        Path target = this.uploadRoot.resolve(rawName).normalize();
        if (!target.startsWith(this.uploadRoot)) {
            throw new SecurityException("Unauthorized image path traversal attempt.");
        }
        if (!Files.exists(target) || !Files.isReadable(target)) {
            throw new IllegalArgumentException("Image file could not be found on disk.");
        }
        try {
            return new UrlResource(target.toUri());
        } catch (MalformedURLException ex) {
            throw new IllegalStateException("Failed to read protected image resource.", ex);
        }
    }
}
