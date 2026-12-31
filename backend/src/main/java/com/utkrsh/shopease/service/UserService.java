package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.enums.Role;
import com.utkrsh.shopease.repository.UserRepository;
import com.utkrsh.shopease.security.JwtService;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final JwtService jwtService;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    public User registerUser(User user) {
        validatePasswordLength(user.getPassword());
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email already registered");
        }

        String hashedPassword = passwordEncoder.encode(user.getPassword());

        user.setPassword(hashedPassword);

        user.setId(null);
        user.setRole(Role.CUSTOMER);

        return userRepository.save(user);
    }

    public String loginUser(String email, String password) {
        validatePasswordLength(password);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password");
        }

       return jwtService.generateToken(
        user.getId(),
        user.getRole(),
        user.getTokenVersion()
);

    }
    private void validatePasswordLength(String password) {

    if (password == null ||
            password.getBytes(StandardCharsets.UTF_8).length > 72) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must be provided and cannot exceed 72 bytes");
    }
}

}
