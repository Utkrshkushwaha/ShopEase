package com.utkrsh.shopease;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<String> registerUser(@RequestBody User user) {

        userService.registerUser(user);

        return ResponseEntity.status(201)
                .body("User registered successfully");
    }

    @PostMapping("/login")
public ResponseEntity<String> loginUser(
        @RequestBody LoginRequest request) {

    String response = userService.loginUser(
            request.getEmail(),
            request.getPassword());

    return ResponseEntity.ok(response);
}

@GetMapping("/me")
public String getCurrentUser(
        @AuthenticationPrincipal Jwt jwt) {

    return "Authenticated User ID: " 
            + jwt.getSubject();
}

}