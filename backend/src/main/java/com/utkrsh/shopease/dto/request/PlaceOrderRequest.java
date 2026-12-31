package com.utkrsh.shopease.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class PlaceOrderRequest {

    @NotBlank(message = "Shipping address is required")
    @Size(max = 500,
          message = "Shipping address cannot exceed 500 characters")
    private String shippingAddress;

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(
            String shippingAddress) {

        this.shippingAddress = shippingAddress;
    }
}