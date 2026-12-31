package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.UpdateProfileRequest;
import com.utkrsh.shopease.dto.response.ProfileResponse;
import com.utkrsh.shopease.service.ProfileService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users/profile")
@SecurityRequirement(name = "bearerAuth")
public class ProfileController {
    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    public ProfileResponse read(@AuthenticationPrincipal Jwt jwt) {
        return profiles.read(Long.valueOf(jwt.getSubject()));
    }

    @PutMapping
    public ProfileResponse update(@AuthenticationPrincipal Jwt jwt,
                                  @Valid @RequestBody UpdateProfileRequest request) {
        return profiles.update(Long.valueOf(jwt.getSubject()), jwt.getClaimAsString("tokenVersion"), request);
    }
}
