package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.service.WishlistService;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/wishlist")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Wishlist")
public class WishlistController {

    private final WishlistService service;

    public WishlistController(WishlistService service) {
        this.service = service;
    }

    @GetMapping
    public List<Long> getWishlist(
            @AuthenticationPrincipal Jwt jwt) {

        return service.getWishlist(
            Long.valueOf(jwt.getSubject()));
    }

    @PutMapping("/{productId}")
    public List<Long> add(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable("productId") Long productId) {

        return service.add(
            Long.valueOf(jwt.getSubject()), productId);
    }

    @DeleteMapping("/{productId}")
    public List<Long> remove(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable("productId") Long productId) {

        return service.remove(
            Long.valueOf(jwt.getSubject()), productId);
    }
}