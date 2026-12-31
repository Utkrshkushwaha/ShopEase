package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.enums.Role;
import com.utkrsh.shopease.repository.UserRepository;
import com.utkrsh.shopease.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserServiceTest {

    private UserRepository userRepository;
    private JwtService jwtService;
    private UserService userService;

    @BeforeEach
    void setUp() {

        userRepository = mock(UserRepository.class);
        jwtService = mock(JwtService.class);

        userService = new UserService(
                userRepository, jwtService);
    }

    @Test
    void shouldRejectDuplicateEmail() {

        User user = new User();

        user.setEmail("test@example.com");
        user.setPassword("Test@12345");

        when(userRepository.existsByEmail(
                "test@example.com"))
                .thenReturn(true);

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> userService.registerUser(user));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(userRepository, never())
                .save(any(User.class));
    }

    @Test
    void shouldRejectUnregisteredEmail() {

        when(userRepository.findByEmail(
                "unknown@example.com"))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> userService.loginUser(
                                "unknown@example.com",
                                "Test@12345"));

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode());

        verifyNoInteractions(jwtService);
    }

    @Test
    void shouldPreventAdminSelfRegistration() {

        User user = new User();

        user.setName("Test User");
        user.setEmail("test@example.com");
        user.setPassword("Test@12345");
        user.setRole(Role.ADMIN);

        when(userRepository.existsByEmail(
                user.getEmail()))
                .thenReturn(false);

        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        User savedUser = userService.registerUser(user);

        assertEquals(Role.CUSTOMER, savedUser.getRole());

        assertNotEquals(
                "Test@12345",
                savedUser.getPassword());
    }
}

