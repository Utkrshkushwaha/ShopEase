package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.PlaceOrderRequest;
import com.utkrsh.shopease.dto.response.OrderDetailsResponse;
import com.utkrsh.shopease.dto.response.OrderResponse;
import com.utkrsh.shopease.entity.Order;
import com.utkrsh.shopease.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Order Management",
     description = "Place, view and cancel customer orders")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/place")
    public ResponseEntity<OrderResponse> placeOrder(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PlaceOrderRequest request) {

        Long userId = Long.valueOf(jwt.getSubject());

        Order order = orderService.placeOrder(
                userId, request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new OrderResponse(order));
    }

    @GetMapping("/history")
public ResponseEntity<List<OrderResponse>> getOrderHistory(
        @AuthenticationPrincipal Jwt jwt) {

    Long userId = Long.valueOf(jwt.getSubject());

    return ResponseEntity.ok(
            orderService.getOrderHistory(userId));
}

@GetMapping("/{orderId}")
public ResponseEntity<OrderDetailsResponse> getOrderDetails(
        @AuthenticationPrincipal Jwt jwt,
        @PathVariable("orderId") Long orderId) {

    Long userId = Long.valueOf(jwt.getSubject());

    return ResponseEntity.ok(
            orderService.getOrderDetails(userId, orderId));
}
@PutMapping("/{orderId}/cancel")
public ResponseEntity<OrderResponse> cancelOrder(
        @AuthenticationPrincipal Jwt jwt,
        @PathVariable("orderId") Long orderId) {

    Long userId = Long.valueOf(jwt.getSubject());

    return ResponseEntity.ok(
            orderService.cancelOrder(userId, orderId));
}

}