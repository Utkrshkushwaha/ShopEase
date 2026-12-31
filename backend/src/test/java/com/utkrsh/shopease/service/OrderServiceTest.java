package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.request.UpdateOrderStatusRequest;
import com.utkrsh.shopease.dto.response.OrderResponse;
import com.utkrsh.shopease.entity.Order;
import com.utkrsh.shopease.enums.OrderStatus;
import com.utkrsh.shopease.repository.CartItemRepository;
import com.utkrsh.shopease.repository.CartRepository;
import com.utkrsh.shopease.repository.OrderItemRepository;
import com.utkrsh.shopease.repository.OrderRepository;
import com.utkrsh.shopease.repository.ProductRepository;
import com.utkrsh.shopease.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class OrderServiceTest {

    private OrderRepository orderRepository;
    private OrderService orderService;

    @BeforeEach
    void setUp() {

        orderRepository = mock(OrderRepository.class);

        orderService = new OrderService(
                orderRepository,
                mock(OrderItemRepository.class),
                mock(CartRepository.class),
                mock(CartItemRepository.class),
                mock(ProductRepository.class),
                mock(UserRepository.class));
    }

    @Test
    void shouldRejectInvalidOrderStatus() {

        UpdateOrderStatusRequest request =
                new UpdateOrderStatusRequest();

        request.setStatus("FLYING");

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> orderService.updateOrderStatus(
                                1L, request));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(orderRepository);
    }

    @Test
    void shouldPreventDeliveredOrderModification() {

        Order order = new Order();

        order.setStatus(OrderStatus.DELIVERED);

        when(orderRepository.findLockedById(1L))
                .thenReturn(Optional.of(order));

        UpdateOrderStatusRequest request =
                new UpdateOrderStatusRequest();

        request.setStatus("SHIPPED");

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> orderService.updateOrderStatus(
                                1L, request));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        assertEquals(
                OrderStatus.DELIVERED,
                order.getStatus());
    }

    @Test
    void shouldConfirmPlacedOrder() {

        Order order = new Order();

        order.setStatus(OrderStatus.PLACED);

        when(orderRepository.findLockedById(1L))
                .thenReturn(Optional.of(order));

        UpdateOrderStatusRequest request =
                new UpdateOrderStatusRequest();

        request.setStatus("CONFIRMED");

        OrderResponse response =
                orderService.updateOrderStatus(
                        1L, request);

        assertEquals(
                OrderStatus.CONFIRMED,
                response.getStatus());
    }
}
