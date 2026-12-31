package com.utkrsh.shopease.dto.response;

import java.math.BigDecimal;

public class CartItemResponse {

    private final Long productId;
    private final String productName;
    private final BigDecimal price;
    private final Integer quantity;
    private final BigDecimal subtotal;

    public CartItemResponse(
            Long productId,
            String productName,
            Double price,
            Integer quantity) {

        this.productId = productId;
        this.productName = productName;
        this.price = BigDecimal.valueOf(price);
        this.quantity = quantity;
        this.subtotal = this.price.multiply(
                BigDecimal.valueOf(quantity));
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }
}
