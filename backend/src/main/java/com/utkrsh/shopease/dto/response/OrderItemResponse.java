package com.utkrsh.shopease.dto.response;

import com.utkrsh.shopease.entity.OrderItem;
import java.math.BigDecimal;

public class OrderItemResponse {

    private final Long productId;
    private final String productName;
    private final Integer quantity;
    private final BigDecimal priceAtPurchase;
    private final BigDecimal subtotal;

    public OrderItemResponse(OrderItem item) {

        this.productId = item.getProduct().getId();
        this.productName = item.getProductName();
        this.quantity = item.getQuantity();
        this.priceAtPurchase = item.getPriceAtPurchase();

        this.subtotal = priceAtPurchase.multiply(
                BigDecimal.valueOf(quantity));
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public BigDecimal getPriceAtPurchase() {
        return priceAtPurchase;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }
}
