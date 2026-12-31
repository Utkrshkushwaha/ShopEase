package com.utkrsh.shopease.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String senderEmail;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${spring.mail.username}") String senderEmail) {

        this.mailSender = mailSender;
        this.senderEmail = senderEmail;
    }

    public void sendPasswordResetOtp(
            String recipient, String otp) {

        if (senderEmail == null || senderEmail.isBlank()) {
            throw new IllegalStateException(
                    "Email service is not configured");
        }

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(senderEmail);
        message.setTo(recipient);
        message.setSubject("ShopEase - Password Reset OTP");

        message.setText("""
                Hello,

                We received a request to reset your ShopEase password.

                Your verification code is:

                %s

                This code expires in 5 minutes.

                Never share this code with anyone.

                If you did not request a password reset,
                you can safely ignore this email.

                Regards,
                Team ShopEase
                """.formatted(otp));

        mailSender.send(message);
    }
}