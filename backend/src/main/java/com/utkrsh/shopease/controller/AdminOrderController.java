package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.dto.request.UpdateOrderStatusRequest;
import com.utkrsh.shopease.dto.response.OrderDetailsResponse;
import com.utkrsh.shopease.dto.response.OrderResponse;
import com.utkrsh.shopease.service.OrderService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.data.domain.Page;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Admin Order Management",
     description = "Manage customer orders and delivery status")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/admin/orders")
@PreAuthorize("hasRole('ADMIN')")
public class AdminOrderController {

    private final OrderService orderService;

    public AdminOrderController(
            OrderService orderService) {

        this.orderService = orderService;
    }

    @GetMapping
    public Page<OrderResponse> getAllOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return orderService.getAllOrders(page, size);
    }

    @GetMapping("/{orderId}")
    public OrderDetailsResponse getOrderDetails(
            @PathVariable("orderId") Long orderId) {

        return orderService.getAdminOrderDetails(orderId);
    }

    @PutMapping("/{orderId}/status")
    public OrderResponse updateOrderStatus(
            @PathVariable("orderId") Long orderId,
            @RequestBody UpdateOrderStatusRequest request) {

        return orderService.updateOrderStatus(
                orderId, request);
    }
}