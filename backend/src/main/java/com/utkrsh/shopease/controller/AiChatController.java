package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.AiChatRequest;
import com.utkrsh.shopease.dto.response.AiChatResponse;
import com.utkrsh.shopease.service.GeminiService;
import com.utkrsh.shopease.security.LoginRateLimiter;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;

@RestController
@RequestMapping("/api/ai")
@Tag(name = "AI Shopping Assistant")
@SecurityRequirement(name = "bearerAuth")
public class AiChatController {

    private final GeminiService geminiService;

    private final LoginRateLimiter limiter =
            new LoginRateLimiter();

    public AiChatController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/chat")
    public AiChatResponse chat(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AiChatRequest request) {

        String userId = jwt.getSubject();

        limiter.begin(userId);

        try {
            return new AiChatResponse(
                    geminiService.chat(request.message()));
        } finally {
            limiter.finish(userId, true);
        }
    }
}