package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.LoginRequest;
import com.utkrsh.shopease.dto.request.RegisterRequest;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.service.UserService;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "User Authentication",
     description = "Registration, login and user authentication")
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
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
       @Valid @RequestBody LoginRequest request) {

    String response = userService.loginUser(
            request.getEmail(),
            request.getPassword());

    return ResponseEntity.ok(response);
}

@GetMapping("/me")
@SecurityRequirement(name = "bearerAuth")
public String getCurrentUser(
        @AuthenticationPrincipal Jwt jwt) {

    return "Authenticated User ID: " 
            + jwt.getSubject();
}

}