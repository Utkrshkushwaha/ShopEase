package com.utkrsh.shopease.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(

    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100,
          message = "Name must contain 2 to 100 characters")
    String name,

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email address")
    @Size(max = 255, message = "Email is too long")
    String email,

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 72,
          message = "Password must contain 8 to 72 characters")
    String password,

    @Size(max = 20, message = "Phone number is too long")
    String phone,

    @Size(max = 255, message = "Address is too long")
    String address

) {
}