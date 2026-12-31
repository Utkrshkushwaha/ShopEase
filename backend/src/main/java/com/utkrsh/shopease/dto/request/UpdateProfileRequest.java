package com.utkrsh.shopease.dto.request;

import jakarta.validation.constraints.*;

public record UpdateProfileRequest(
        @NotBlank @Size(min = 2, max = 100) String name,
        @Pattern(regexp = "[0-9]{10}", message = "Enter a 10-digit mobile number") String phone,
        @Size(max = 255) String address) {

    public UpdateProfileRequest {
        name = name == null ? null : name.strip();
        phone = optional(phone);
        address = optional(address);
    }

    private static String optional(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
