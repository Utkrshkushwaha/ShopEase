package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Category;
import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.repository.CategoryRepository;
import com.utkrsh.shopease.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProductServiceTest {

    private ProductRepository productRepository;
    private CategoryRepository categoryRepository;
    private ProductService productService;

    @BeforeEach
    void setUp() {

        productRepository = mock(ProductRepository.class);

        categoryRepository = mock(CategoryRepository.class);

        productService = new ProductService(
                productRepository,
                categoryRepository);
    }

    @Test
    void shouldFindProductById() {

        Product product = new Product();

        product.setId(1L);
        product.setName("Wireless Mouse");
        product.setPrice(799.0);

        when(productRepository.findById(1L))
                .thenReturn(Optional.of(product));

        Product result = productService.getProductById(1L);

        assertEquals("Wireless Mouse", result.getName());

        assertEquals(Double.valueOf(799.0), result.getPrice());

        verify(productRepository).findById(1L);
    }

    @Test
    void shouldReturn404WhenProductNotFound() {

        when(productRepository.findById(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> productService.getProductById(999L));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    void shouldRejectNegativePrice() {

        Product product = new Product();

        product.setName("Gaming Keyboard");
        product.setPrice(-500.0);
        product.setStockQuantity(10);

        Category category = new Category();
        category.setId(3L);

        product.setCategory(category);

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> productService.addProduct(product));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        assertEquals(
                "Product price must be greater than zero",
                exception.getReason());

        verify(productRepository, never())
                .save(any(Product.class));
    }

    @Test
    void shouldRejectInvalidPageSize() {

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> productService.getPaginatedProducts(
                                0, 101, "price", "asc"));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(productRepository);
    }
}
