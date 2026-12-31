package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.entity.PasswordResetOtp;
import com.utkrsh.shopease.repository.UserRepository;
import com.utkrsh.shopease.repository.PasswordResetOtpRepository;
import com.utkrsh.shopease.security.OtpGenerator;
import com.utkrsh.shopease.dto.request.ResetPasswordRequest;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.BadJwtException;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@Transactional
class PasswordResetServiceTest {

    @Autowired
    private PasswordResetService resetService;

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetOtpRepository otpRepository;

    @Autowired
    private JwtDecoder jwtDecoder;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private EmailService emailService;

    @MockitoBean
    private OtpGenerator otpGenerator;

    private User user;
    private String email;

    private static final String OTP = "123456";
    private static final String OLD_PASSWORD = "TestOld@123";
    private static final String NEW_PASSWORD = "TestNew@456";

    @BeforeEach
    void setup() {

        email = UUID.randomUUID() + "@example.com";

        User account = new User();

        account.setName("Recovery Test");
        account.setEmail(email);
        account.setPassword(OLD_PASSWORD);

        user = userService.registerUser(account);

        entityManager.flush();

        when(otpGenerator.generateOtp()).thenReturn(OTP);
    }

    @Test
    void shouldGenerateAndHashOtp() {

        resetService.requestOtp(email);

        PasswordResetOtp record = otpRepository
                .findByUserId(user.getId())
                .orElseThrow();

        assertNotEquals(OTP, record.getOtpHash());

        assertTrue(new BCryptPasswordEncoder()
                .matches(OTP, record.getOtpHash()));

        assertEquals(0, record.getAttempts());

        assertTrue(record.getExpiresAt()
                .isAfter(Instant.now()));

        verify(emailService)
                .sendPasswordResetOtp(email, OTP);
    }

    @Test
    void shouldIgnoreUnknownEmail() {

        resetService.requestOtp(
                UUID.randomUUID() + "@example.com");

        verifyNoInteractions(emailService);
    }

    @Test
    void shouldPreventImmediateResend() {

        resetService.requestOtp(email);
        resetService.requestOtp(email);

        verify(emailService, times(1))
                .sendPasswordResetOtp(email, OTP);
    }

    @Test
    void shouldBlockAfterFiveIncorrectAttempts() {

        resetService.requestOtp(email);

        for (int i = 0; i < 5; i++) {

            boolean result = resetService.resetPassword(
                    new ResetPasswordRequest(
                            email, "999999", NEW_PASSWORD));

            assertFalse(result);
        }

        PasswordResetOtp record = otpRepository
                .findByUserId(user.getId())
                .orElseThrow();

        assertEquals(5, record.getAttempts());

        assertFalse(resetService.resetPassword(
                new ResetPasswordRequest(
                        email, OTP, NEW_PASSWORD)));
    }

    @Test
    void shouldRejectExpiredOtp() {

        resetService.requestOtp(email);

        PasswordResetOtp record = otpRepository
                .findByUserId(user.getId())
                .orElseThrow();

        record.setExpiresAt(
                Instant.now().minusSeconds(60));

        otpRepository.saveAndFlush(record);

        assertFalse(resetService.resetPassword(
                new ResetPasswordRequest(
                        email, OTP, NEW_PASSWORD)));

        assertTrue(otpRepository
                .findByUserId(user.getId()).isEmpty());
    }

    @Test
    void shouldResetPasswordAndInvalidateOldJwt() {

        String oldToken = userService.loginUser(
                email, OLD_PASSWORD);

        assertDoesNotThrow(() -> jwtDecoder.decode(oldToken));

        resetService.requestOtp(email);

        assertTrue(resetService.resetPassword(
                new ResetPasswordRequest(
                        email, OTP, NEW_PASSWORD)));

        entityManager.flush();
        entityManager.clear();

        User updated = userRepository
                .findById(user.getId())
                .orElseThrow();

        assertEquals(1L, updated.getTokenVersion());

        assertTrue(new BCryptPasswordEncoder()
                .matches(NEW_PASSWORD, updated.getPassword()));

        assertTrue(otpRepository
                .findByUserId(user.getId()).isEmpty());

        assertThrows(BadJwtException.class,
                () -> jwtDecoder.decode(oldToken));

        String newToken = userService.loginUser(
                email, NEW_PASSWORD);

        assertDoesNotThrow(() -> jwtDecoder.decode(newToken));

        assertFalse(resetService.resetPassword(
                new ResetPasswordRequest(
                        email, OTP, NEW_PASSWORD)));
    }
}