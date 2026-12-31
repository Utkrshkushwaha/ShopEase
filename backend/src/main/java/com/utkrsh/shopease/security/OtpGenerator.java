package com.utkrsh.shopease.security;

import java.security.SecureRandom;
import java.util.Locale;

import org.springframework.stereotype.Component;

@Component
public class OtpGenerator {

    private final SecureRandom random = new SecureRandom();

    public String generateOtp() {

        return String.format(
                Locale.ROOT,
                "%06d",
                random.nextInt(1_000_000));
    }
}