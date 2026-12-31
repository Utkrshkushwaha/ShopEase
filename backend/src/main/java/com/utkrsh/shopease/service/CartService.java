package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.response.CartItemResponse;
import com.utkrsh.shopease.dto.response.CartResponse;
import com.utkrsh.shopease.entity.Cart;
import com.utkrsh.shopease.entity.CartItem;
import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.repository.CartItemRepository;
import com.utkrsh.shopease.repository.CartRepository;
import com.utkrsh.shopease.repository.ProductRepository;
import com.utkrsh.shopease.repository.UserRepository;
import java.util.List;
import java.util.ArrayList;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CartItemRepository cartItemRepository;

    public CartService(
            CartRepository cartRepository,
            UserRepository userRepository,
            ProductRepository productRepository,
            CartItemRepository cartItemRepository) {

        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.cartItemRepository = cartItemRepository;
    }

    @Transactional
    public Cart getOrCreateCart(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                    new ResponseStatusException(
        HttpStatus.NOT_FOUND,
        "User not found"));

        return cartRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Cart cart = new Cart();
                    cart.setUser(user);
                    return cartRepository.save(cart);
                });
    }

    @Transactional
    public CartItem addToCart(
            Long userId, Long productId, Integer quantity) {

        if (quantity == null || quantity <= 0) {
           throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Invalid quantity");
        }

        if (productId == null) {
           throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Invalid product ID");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() ->
                    new ResponseStatusException(
        HttpStatus.NOT_FOUND,
        "Product not found"));

        Cart cart = getOrCreateCart(userId);

        CartItem cartItem = cartItemRepository
                .findByCartIdAndProductId(cart.getId(), productId)
                .orElseGet(() -> {
                    CartItem item = new CartItem();
                    item.setCart(cart);
                    item.setProduct(product);
                    item.setQuantity(0);
                    return item;
                });

        long totalQuantity =
                (long) cartItem.getQuantity() + quantity;

        if (product.getStockQuantity() == null ||
                totalQuantity > product.getStockQuantity()) {
            throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "Insufficient stock");
        }

        cartItem.setQuantity((int) totalQuantity);

        return cartItemRepository.save(cartItem);
    }

    @Transactional(readOnly = true)
public List<CartItemResponse> viewCart(Long userId) {

    Cart cart = cartRepository.findByUserId(userId)
            .orElse(null);

    List<CartItemResponse> response = new ArrayList<>();

    if (cart == null) {
        return response;
    }

    List<CartItem> cartItems =
            cartItemRepository.findByCartId(cart.getId());

    for (CartItem item : cartItems) {

        Product product = item.getProduct();

        response.add(new CartItemResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                item.getQuantity()
        ));
    }

    return response;
}

@Transactional
public void updateQuantity(
        Long userId, Long productId, Integer quantity) {

    if (quantity == null || quantity <= 0) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Quantity must be greater than zero");
    }

    if (productId == null || productId <= 0) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid product ID");
    }

    Cart cart = cartRepository.findByUserId(userId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Cart not found"));

    CartItem cartItem = cartItemRepository
            .findByCartIdAndProductId(cart.getId(), productId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found in cart"));

    Product product = cartItem.getProduct();

    if (product.getStockQuantity() == null ||
            quantity > product.getStockQuantity()) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Insufficient stock");
    }

    cartItem.setQuantity(quantity);

    cartItemRepository.save(cartItem);
}

@Transactional
public void removeFromCart(Long userId, Long productId) {

    if (productId == null || productId <= 0) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid product ID");
    }

    Cart cart = cartRepository.findByUserId(userId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Cart not found"));

    CartItem cartItem = cartItemRepository
            .findByCartIdAndProductId(cart.getId(), productId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found in cart"));

    cartItemRepository.delete(cartItem);
}

@Transactional(readOnly = true)
public CartResponse getCartWithTotal(Long userId) {

    List<CartItemResponse> items = viewCart(userId);

    BigDecimal totalAmount = BigDecimal.ZERO;

    for (CartItemResponse item : items) {
        totalAmount = totalAmount.add(item.getSubtotal());
    }

    return new CartResponse(items, totalAmount);
}

}
