package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.entity.PasswordResetOtp;
import com.utkrsh.shopease.repository.PasswordResetOtpRepository;
import com.utkrsh.shopease.security.OtpGenerator;
import com.utkrsh.shopease.dto.request.ResetPasswordRequest;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.time.Instant;
import java.nio.charset.StandardCharsets;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordResetService {

    private final PasswordResetOtpRepository otpRepository;
    private final EmailService emailService;
    private final OtpGenerator otpGenerator;
    private final EntityManager entityManager;
    private final TransactionTemplate transactionTemplate;

    private final BCryptPasswordEncoder encoder =
            new BCryptPasswordEncoder();

    private static final int OTP_EXPIRY = 300;
    private static final int RESEND_DELAY = 60;
    private static final int MAX_ATTEMPTS = 5;

    public PasswordResetService(
            PasswordResetOtpRepository otpRepository,
            EmailService emailService,
            OtpGenerator otpGenerator,
            EntityManager entityManager,
            TransactionTemplate transactionTemplate) {

        this.otpRepository = otpRepository;
        this.emailService = emailService;
        this.otpGenerator = otpGenerator;
        this.entityManager = entityManager;
        this.transactionTemplate = transactionTemplate;
    }

    private User findLockedUser(String email) {

        return entityManager.createQuery(
                "SELECT u FROM User u WHERE u.email = :email",
                User.class)
                .setParameter("email", email.trim())
                .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                .getResultStream()
                .findFirst()
                .orElse(null);
    }

    public void requestOtp(String email) {

        String otp = otpGenerator.generateOtp();

        String recipient = transactionTemplate.execute(status -> {

            User user = findLockedUser(email);

            if (user == null) {
                return null;
            }

            Instant now = Instant.now();

            PasswordResetOtp record = otpRepository
                    .findByUserId(user.getId())
                    .orElseGet(PasswordResetOtp::new);

            if (record.getCreatedAt() != null &&
                    now.isBefore(record.getCreatedAt()
                            .plusSeconds(RESEND_DELAY))) {
                return null;
            }

            record.setUser(user);
            record.setOtpHash(encoder.encode(otp));
            record.setCreatedAt(now);
            record.setExpiresAt(now.plusSeconds(OTP_EXPIRY));
            record.setAttempts(0);

            otpRepository.save(record);

            return user.getEmail();
        });

        if (recipient != null) {
            emailService.sendPasswordResetOtp(recipient, otp);
        }
    }

    @Transactional
    public boolean resetPassword(ResetPasswordRequest request) {

        String password = request.newPassword();

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password cannot exceed 72 bytes");
        }

        User user = findLockedUser(request.email());

        if (user == null) {
            return false;
        }

        PasswordResetOtp record = otpRepository
                .findByUserId(user.getId())
                .orElse(null);

        if (record == null) {
            return false;
        }

        if (!Instant.now().isBefore(record.getExpiresAt())) {
            otpRepository.delete(record);
            return false;
        }

        if (record.getAttempts() >= MAX_ATTEMPTS) {
            return false;
        }

        if (!encoder.matches(request.otp(), record.getOtpHash())) {

            record.setAttempts(record.getAttempts() + 1);

            otpRepository.save(record);

            return false;
        }

        user.setPassword(encoder.encode(password));
        user.incrementTokenVersion();

        otpRepository.delete(record);

        return true;
    }
}