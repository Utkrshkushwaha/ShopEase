package com.utkrsh.shopease.config;

import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;

@Configuration
@OpenAPIDefinition(
    info = @Info(
        title = "ShopEase E-Commerce API",
        version = "1.0.0",
        description = "REST APIs for products, categories, "
                + "authentication, shopping carts, orders "
                + "and administration.",
        contact = @Contact(
            name = "Utkarsh Kushwaha",
            url = "https://github.com/Utkrshkushwaha"
        )
    )
)
@SecurityScheme(
    name = "bearerAuth",
    type = SecuritySchemeType.HTTP,
    scheme = "bearer",
    bearerFormat = "JWT"
)
public class OpenApiConfig {

}
