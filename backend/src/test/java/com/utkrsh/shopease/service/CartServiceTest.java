package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Cart;
import com.utkrsh.shopease.entity.CartItem;
import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.repository.CartItemRepository;
import com.utkrsh.shopease.repository.CartRepository;
import com.utkrsh.shopease.repository.ProductRepository;
import com.utkrsh.shopease.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CartServiceTest {

    private CartRepository cartRepository;
    private UserRepository userRepository;
    private ProductRepository productRepository;
    private CartItemRepository cartItemRepository;

    private CartService cartService;

    @BeforeEach
    void setUp() {

        cartRepository = mock(CartRepository.class);

        userRepository = mock(UserRepository.class);

        productRepository = mock(ProductRepository.class);

        cartItemRepository = mock(CartItemRepository.class);

        cartService = new CartService(
                cartRepository,
                userRepository,
                productRepository,
                cartItemRepository);
    }

    @Test
    void shouldRejectNegativeQuantity() {

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> cartService.addToCart(
                                1L, 1L, -5));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(cartItemRepository);
    }

    @Test
    void shouldRejectMissingProduct() {

        when(productRepository.findById(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> cartService.addToCart(
                                1L, 999L, 2));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(cartItemRepository, never())
                .save(any(CartItem.class));
    }

    @Test
    void shouldRejectInsufficientStock() {

        Product product = new Product();

        product.setId(1L);
        product.setStockQuantity(5);

        User user = new User();
        user.setId(1L);

        Cart cart = new Cart();

        cart.setId(1L);
        cart.setUser(user);

        when(productRepository.findById(1L))
                .thenReturn(Optional.of(product));

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(cartRepository.findByUserId(1L))
                .thenReturn(Optional.of(cart));

        when(cartItemRepository
                .findByCartIdAndProductId(1L, 1L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> cartService.addToCart(
                                1L, 1L, 10));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(cartItemRepository, never())
                .save(any(CartItem.class));
    }
}
