package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.request.ChangePasswordRequest;
import com.utkrsh.shopease.entity.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ChangePasswordServiceTest {
    private final EntityManager em = mock(EntityManager.class);
    private final ChangePasswordService service = new ChangePasswordService(em);
    private final User user = new User();
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final String before = encoder.encode("example-before");

    ChangePasswordServiceTest() {
        user.setPassword(before);
        when(em.find(User.class, 5L)).thenReturn(user);
    }

    @Test void rotatesPasswordAndRevokesSessions() {
        Query query = mock(Query.class, RETURNS_SELF);
        when(em.createQuery(anyString())).thenReturn(query);
        service.change(5L, "0", new ChangePasswordRequest("example-before", "example-after"));
        verify(query).executeUpdate();
        assertTrue(encoder.matches("example-after", user.getPassword()));
        assertEquals(1L, user.getTokenVersion());
    }

    private void rejected(String old, String next, String version, int status) {
        var error = assertThrows(ResponseStatusException.class, () ->
                service.change(5L, version, new ChangePasswordRequest(old, next)));
        assertEquals(status, error.getStatusCode().value());
        assertEquals(before, user.getPassword());
        assertEquals(0L, user.getTokenVersion());
        verify(em, never()).createQuery(anyString());
    }

    @Test void rejectsWrongPassword() { rejected("wrong-example", "example-after", "0", 400); }
    @Test void rejectsReuse() { rejected("example-before", "example-before", "0", 400); }
    @Test void rejectsStaleToken() { rejected("example-before", "example-after", "1", 401); }
    @Test void rejectsExcessBytes() { rejected("example-before", "é".repeat(37), "0", 400); }
}
