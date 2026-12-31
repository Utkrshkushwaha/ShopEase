package com.utkrsh.shopease.dto.response;

import java.math.BigDecimal;
import java.util.List;

public class CartResponse {

    private final List<CartItemResponse> items;
    private final BigDecimal totalAmount;

    public CartResponse(
            List<CartItemResponse> items,
            BigDecimal totalAmount) {

        this.items = items;
        this.totalAmount = totalAmount;
    }

    public List<CartItemResponse> getItems() {
        return items;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }
}
