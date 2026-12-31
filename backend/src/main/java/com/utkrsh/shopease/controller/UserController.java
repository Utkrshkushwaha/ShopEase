package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.LoginRequest;
import com.utkrsh.shopease.dto.request.RegisterRequest;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.service.UserService;
import com.utkrsh.shopease.security.LoginRateLimiter;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "User Authentication",
     description = "Registration, login and user authentication")
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final LoginRateLimiter loginRateLimiter;

    public UserController(
            UserService userService,
            LoginRateLimiter loginRateLimiter) {

        this.userService = userService;
        this.loginRateLimiter = loginRateLimiter;
    }

    @PostMapping("/register")
    public ResponseEntity<String> registerUser(
            @Valid @RequestBody RegisterRequest request) {

        User user = new User();

        user.setName(request.name().trim());
        user.setEmail(request.email());
        user.setPassword(request.password());
        user.setPhone(request.phone());
        user.setAddress(request.address());

        userService.registerUser(user);

        return ResponseEntity.status(201)
                .body("User registered successfully");
    }

    @PostMapping("/login")
    public ResponseEntity<String> loginUser(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        String ip = httpRequest.getRemoteAddr();

        loginRateLimiter.begin(ip);

        boolean failed = false;

        try {
            String token = userService.loginUser(
                    request.getEmail(),
                    request.getPassword());

            return ResponseEntity.ok(token);

        } catch (ResponseStatusException ex) {

            failed = ex.getStatusCode().value()
                    == HttpStatus.UNAUTHORIZED.value();

            throw ex;

        } finally {
            loginRateLimiter.finish(ip, failed);
        }
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    public String getCurrentUser(
            @AuthenticationPrincipal Jwt jwt) {

        return "Authenticated User ID: "
                + jwt.getSubject();
    }
}