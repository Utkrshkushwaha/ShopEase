package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.request.UpdateProfileRequest;
import com.utkrsh.shopease.dto.response.ProfileResponse;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProfileServiceTest {
    private final UserRepository users = mock(UserRepository.class);
    private final EntityManager em = mock(EntityManager.class);
    private final ProfileService service = new ProfileService(users, em);

    @Test
    void returnsOnlyProfileData() {
        User user = new User();
        user.setName("Demo");
        user.setEmail("demo@example.com");
        user.setPassword("private");
        when(users.findById(3L)).thenReturn(Optional.of(user));
        assertEquals(new ProfileResponse("Demo", "demo@example.com", null, null), service.read(3L));
    }

    @Test
    void missingUserRequiresLogin() {
        when(users.findById(3L)).thenReturn(Optional.empty());
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> service.read(3L)).getStatusCode().value());
    }

    @Test
    void updatesOnlyTheSignedInProfile() {
        User user = new User();
        user.setEmail("demo@example.com");
        when(users.findById(3L)).thenReturn(Optional.of(user));
        Query query = mock(Query.class, RETURNS_SELF);
        when(em.createQuery(anyString())).thenReturn(query);
        when(query.executeUpdate()).thenReturn(1);
        var result = service.update(3L, "2", new UpdateProfileRequest(" Demo ", " ", " Home "));
        verify(query).setParameter("id", 3L);
        verify(query).setParameter("version", 2L);
        assertEquals(new ProfileResponse("Demo", "demo@example.com", null, "Home"), result);
    }

    @Test
    void rejectsStaleSessionDuringUpdate() {
        when(users.findById(3L)).thenReturn(Optional.of(new User()));
        Query query = mock(Query.class, RETURNS_SELF);
        when(em.createQuery(anyString())).thenReturn(query);
        when(query.executeUpdate()).thenReturn(0);
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> service.update(3L, "0", new UpdateProfileRequest("Demo", null, null)))
                .getStatusCode().value());
    }
}
