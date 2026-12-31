package com.utkrsh.shopease.dto.response;

import com.utkrsh.shopease.entity.Order;
import com.utkrsh.shopease.enums.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class OrderResponse {

    private final Long orderId;
    private final BigDecimal totalAmount;
    private final LocalDateTime orderDate;
    private final OrderStatus status;
    private final String shippingAddress;

    public OrderResponse(Order order) {

        this.orderId = order.getId();
        this.totalAmount = order.getTotalAmount();
        this.orderDate = order.getOrderDate();
        this.status = order.getStatus();
        this.shippingAddress = order.getShippingAddress();
    }

    public Long getOrderId() {
        return orderId;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public LocalDateTime getOrderDate() {
        return orderDate;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }
}
