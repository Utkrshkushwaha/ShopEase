package com.utkrsh.shopease.security;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final int MAX_CLIENTS = 10000;

    private static final long WINDOW =
            Duration.ofMinutes(15).toNanos();

    private static final class Attempts {
        final ArrayDeque<Long> failures = new ArrayDeque<>();
        int pending;
    }

    private final Map<String, Attempts> clients = new HashMap<>();

    private long lastCleanup = System.nanoTime();

    public synchronized void begin(String ip) {

        long now = System.nanoTime();

        if (now - lastCleanup >= Duration.ofMinutes(1).toNanos()) {

            clients.values().removeIf(attempts -> {
                expire(attempts, now);
                return attempts.failures.isEmpty()
                        && attempts.pending == 0;
            });

            lastCleanup = now;
        }

        if (!clients.containsKey(ip)
                && clients.size() >= MAX_CLIENTS) {
            throw blocked();
        }

        Attempts attempts = clients.computeIfAbsent(
                ip, key -> new Attempts());

        expire(attempts, now);

        if (attempts.failures.size() + attempts.pending
                >= MAX_ATTEMPTS) {
            throw blocked();
        }

        attempts.pending++;
    }

    public synchronized void finish(String ip, boolean failed) {

        Attempts attempts = clients.get(ip);

        if (attempts == null) {
            return;
        }

        attempts.pending--;

        if (failed) {
            attempts.failures.addLast(System.nanoTime());
        }

        if (attempts.pending == 0 && attempts.failures.isEmpty()) {
            clients.remove(ip);
        }
    }

    private void expire(Attempts attempts, long now) {

        while (!attempts.failures.isEmpty()
                && now - attempts.failures.peekFirst() >= WINDOW) {

            attempts.failures.removeFirst();
        }
    }

    private ResponseStatusException blocked() {

        return new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many login attempts. Please try again later.");
    }
}