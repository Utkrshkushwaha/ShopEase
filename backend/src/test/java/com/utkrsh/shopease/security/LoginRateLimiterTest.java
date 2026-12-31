package com.utkrsh.shopease.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class LoginRateLimiterTest {

    private final LoginRateLimiter limiter =
            new LoginRateLimiter();

    @Test
    void shouldAllowFiveFailedAttempts() {

        for (int i = 0; i < 5; i++) {
            assertDoesNotThrow(() -> limiter.begin("client-a"));
            limiter.finish("client-a", true);
        }
    }

    @Test
    void shouldBlockSixthAttempt() {

        for (int i = 0; i < 5; i++) {
            limiter.begin("client-a");
            limiter.finish("client-a", true);
        }

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> limiter.begin("client-a"));

        assertEquals(
                HttpStatus.TOO_MANY_REQUESTS,
                exception.getStatusCode());
    }

    @Test
    void shouldNotBlockDifferentClient() {

        for (int i = 0; i < 5; i++) {
            limiter.begin("client-a");
            limiter.finish("client-a", true);
        }

        assertDoesNotThrow(() -> limiter.begin("client-b"));

        limiter.finish("client-b", false);
    }

    @Test
    void shouldNotCountSuccessfulLogins() {

        for (int i = 0; i < 10; i++) {
            assertDoesNotThrow(() -> limiter.begin("client-a"));
            limiter.finish("client-a", false);
        }
    }
}