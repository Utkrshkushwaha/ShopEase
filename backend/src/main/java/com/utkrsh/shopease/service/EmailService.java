package com.utkrsh.shopease.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class EmailService {

    @Value("${app.email.brevo-enabled:false}")
    private boolean useBrevo;

    @Value("${app.email.brevo-key:}")
    private String brevoKey;

    private static final class Api {
        static final RestClient CLIENT = create();

        private static RestClient create() {
            HttpClient http = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(5)).build();
            var factory = new JdkClientHttpRequestFactory(http);
            factory.setReadTimeout(Duration.ofSeconds(10));
            return RestClient.builder().requestFactory(factory).build();
        }
    }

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

        if (!useBrevo) {
            mailSender.send(message);
            return;
        }
        if (brevoKey == null || brevoKey.isBlank()) {
            throw new IllegalStateException("Email service is not configured");
        }

        var payload = Map.of(
                "sender", Map.of("name", "ShopEase", "email", senderEmail),
                "to", List.of(Map.of("email", recipient)),
                "subject", message.getSubject(),
                "textContent", message.getText());
        try {
            var response = Api.CLIENT.post()
                    .uri("https://api.brevo.com/v3/smtp/email")
                    .header("api-key", brevoKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve().toBodilessEntity();
            if (response.getStatusCode().value() != 201) {
                throw new IllegalStateException("Email delivery request failed");
            }
        } catch (RestClientException e) {
            // Avoid logging provider response bodies, addresses and OTPs.
            throw new IllegalStateException("Email delivery request failed");
        }
    }
}