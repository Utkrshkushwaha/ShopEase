package com.utkrsh.shopease.media;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.net.URI;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class CatalogImages {
    @PersistenceContext
    private EntityManager db;

    @GetMapping(value = "/api/images/{id}", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> image(@PathVariable("id") UUID id) {
        CatalogImage image = db.find(CatalogImage.class, id.toString());
        if (image == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS))
                .contentType(MediaType.IMAGE_JPEG).body(image.bytes());
    }

    // Called only inside the same transaction as the product or category save.
    public static String resolve(EntityManager db, String value) {
        if (value == null || value.isBlank()) return null;
        value = value.strip();
        try {
            if (value.startsWith("data:image/jpeg;base64,")) {
                byte[] jpeg = CatalogJpeg.decode(value.substring(23));
                String id = UUID.randomUUID().toString();
                db.persist(new CatalogImage(id, jpeg));
                return "/images/" + id;
            }
            if (value.length() <= 2048) {
                if (value.startsWith("/images/")) {
                    String id = UUID.fromString(value.substring(8)).toString();
                    if (db.find(CatalogImage.class, id) != null) return "/images/" + id;
                } else {
                    URI uri = URI.create(value);
                    if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                            && uri.getUserInfo() == null) return value;
                }
            }
        } catch (IllegalArgumentException ignored) {
            // Malformed media and URLs share one client-facing error.
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid image or HTTPS URL");
    }
}
