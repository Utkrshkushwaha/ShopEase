package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.ForgotPasswordRequest;
import com.utkrsh.shopease.dto.request.ResetPasswordRequest;
import com.utkrsh.shopease.service.PasswordResetService;
import com.utkrsh.shopease.security.LoginRateLimiter;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.annotation.PreDestroy;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.RejectedExecutionException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Password Recovery")
public class PasswordResetController {

    private static final Logger log =
            LoggerFactory.getLogger(PasswordResetController.class);

    private final PasswordResetService resetService;

    private final LoginRateLimiter requestLimiter =
            new LoginRateLimiter();

    private final LoginRateLimiter verificationLimiter =
            new LoginRateLimiter();

    private final ThreadPoolExecutor mailExecutor =
            new ThreadPoolExecutor(
                    2, 2, 30, TimeUnit.SECONDS,
                    new ArrayBlockingQueue<>(30));

    public PasswordResetController(
            PasswordResetService resetService) {

        this.resetService = resetService;
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest httpRequest) {

        String ip = httpRequest.getRemoteAddr();

        requestLimiter.begin(ip);

        try {
            mailExecutor.execute(() -> {
                try {
                    resetService.requestOtp(request.email());
                } catch (RuntimeException ex) {
                    log.error("Password recovery processing failed");
                }
            });
        } catch (RejectedExecutionException ex) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Please try again later");

        } finally {
            requestLimiter.finish(ip, true);
        }

        return ResponseEntity.accepted().body(
                "If the email is registered, a verification code will be sent.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest httpRequest) {

        String ip = httpRequest.getRemoteAddr();

        verificationLimiter.begin(ip);

        boolean success = false;

        try {
            success = resetService.resetPassword(request);

            if (!success) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid or expired verification code");
            }

            return ResponseEntity.ok(
                    "Password reset successfully. Please sign in again.");

        } finally {
            verificationLimiter.finish(ip, !success);
        }
    }

    @PreDestroy
    public void shutdown() {
        mailExecutor.shutdown();
    }
}