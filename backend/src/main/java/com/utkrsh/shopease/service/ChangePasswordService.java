package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.request.ChangePasswordRequest;
import com.utkrsh.shopease.entity.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ChangePasswordService {
    private final EntityManager em;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public ChangePasswordService(EntityManager em) {
        this.em = em;
    }

    @Transactional
    public void change(Long id, String version, ChangePasswordRequest request) {
        String old = request.currentPassword();
        String next = request.newPassword();
        if (old.getBytes(StandardCharsets.UTF_8).length > 72 ||
                next.getBytes(StandardCharsets.UTF_8).length > 72 ||
                next.isBlank() || next.length() < 8 || old.equals(next)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different valid password");
        }
        User user = em.find(User.class, id);
        if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        em.refresh(user, LockModeType.PESSIMISTIC_WRITE);
        if (!Long.toString(user.getTokenVersion()).equals(version)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired");
        }
        if (!encoder.matches(old, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check your current password");
        }
        em.createQuery("delete from PasswordResetOtp o where o.user = :owner")
                .setParameter("owner", user).executeUpdate();
        user.setPassword(encoder.encode(next));
        user.incrementTokenVersion();
    }
}
