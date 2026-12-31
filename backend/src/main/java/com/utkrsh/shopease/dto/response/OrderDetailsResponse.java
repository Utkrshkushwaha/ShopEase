package com.utkrsh.shopease.dto.response;

import java.util.List;

public class OrderDetailsResponse {

    private final OrderResponse order;
    private final List<OrderItemResponse> items;

    public OrderDetailsResponse(
            OrderResponse order,
            List<OrderItemResponse> items) {

        this.order = order;
        this.items = items;
    }

    public OrderResponse getOrder() {
        return order;
    }

    public List<OrderItemResponse> getItems() {
        return items;
    }
}
