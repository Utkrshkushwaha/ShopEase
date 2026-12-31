package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.AddToCartRequest;
import com.utkrsh.shopease.dto.response.CartResponse;
import com.utkrsh.shopease.service.CartService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Cart Management",
     description = "Manage shopping cart items and quantities")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @PostMapping("/add")
    public String addToCart(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AddToCartRequest request) {

        Long userId = Long.valueOf(jwt.getSubject());

        cartService.addToCart(
                userId,
                request.getProductId(),
                request.getQuantity()
        );

        return "Product added to cart successfully";
    }

   @GetMapping
public CartResponse viewCart(
        @AuthenticationPrincipal Jwt jwt) {

    Long userId = Long.valueOf(jwt.getSubject());

    return cartService.getCartWithTotal(userId);
}

@PutMapping("/update")
public String updateQuantity(
        @AuthenticationPrincipal Jwt jwt,
        @Valid @RequestBody AddToCartRequest request) {

    Long userId = Long.valueOf(jwt.getSubject());

    cartService.updateQuantity(
            userId,
            request.getProductId(),
            request.getQuantity()
    );

    return "Cart quantity updated successfully";
}
@DeleteMapping("/remove/{productId}")
public String removeFromCart(
        @AuthenticationPrincipal Jwt jwt,
        @PathVariable("productId") Long productId) {

    Long userId = Long.valueOf(jwt.getSubject());

    cartService.removeFromCart(userId, productId);

    return "Product removed from cart successfully";
}

}
