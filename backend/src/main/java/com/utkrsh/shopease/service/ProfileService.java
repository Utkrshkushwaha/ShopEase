package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.request.UpdateProfileRequest;
import com.utkrsh.shopease.dto.response.ProfileResponse;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileService {
    private final UserRepository users;
    private final EntityManager entityManager;

    public ProfileService(UserRepository users, EntityManager entityManager) {
        this.users = users;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public ProfileResponse read(Long id) {
        User user = users.findById(id).orElseThrow(ProfileService::expired);
        return new ProfileResponse(user.getName(), user.getEmail(), user.getPhone(), user.getAddress());
    }

    @Transactional
    public ProfileResponse update(Long id, String version, UpdateProfileRequest request) {
        ProfileResponse current = read(id);
        // Only change personal fields. Never rewrite password, role or session version.
        int changed = entityManager.createQuery("""
                update User u set u.name = :name, u.phone = :phone, u.address = :address
                where u.id = :id and u.tokenVersion = :version
                """)
                .setParameter("name", request.name())
                .setParameter("phone", request.phone())
                .setParameter("address", request.address())
                .setParameter("id", id)
                .setParameter("version", Long.valueOf(version))
                .executeUpdate();
        if (changed != 1) throw expired();
        return new ProfileResponse(request.name(), current.email(), request.phone(), request.address());
    }

    private static ResponseStatusException expired() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again");
    }
}
