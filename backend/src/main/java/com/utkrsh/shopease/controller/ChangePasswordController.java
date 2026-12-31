package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.ChangePasswordRequest;
import com.utkrsh.shopease.security.LoginRateLimiter;
import com.utkrsh.shopease.service.ChangePasswordService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
public class ChangePasswordController {
    private final ChangePasswordService service;
    private final LoginRateLimiter limiter;

    public ChangePasswordController(ChangePasswordService service, LoginRateLimiter limiter) {
        this.service = service;
        this.limiter = limiter;
    }

    @PutMapping("/api/users/change-password")
    @SecurityRequirement(name = "bearerAuth")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void change(@AuthenticationPrincipal Jwt jwt,
                       @Valid @RequestBody ChangePasswordRequest request) {
        Long id = Long.valueOf(jwt.getSubject());
        String key = "password-change:" + id;
        limiter.begin(key);
        boolean failed = true;
        try {
            service.change(id, jwt.getClaimAsString("tokenVersion"), request);
            failed = false;
        } finally {
            limiter.finish(key, failed);
        }
    }
}
