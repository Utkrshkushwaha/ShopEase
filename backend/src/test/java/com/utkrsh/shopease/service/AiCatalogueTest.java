package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Product;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AiCatalogueTest {
    private final ProductService products = mock(ProductService.class);
    private final AiCatalogue catalogue = new AiCatalogue(products);

    private Product shoes() {
        Product item = new Product();
        item.setName("Sports Shoes");
        item.setPrice(1499.0);
        item.setStockQuantity(437);
        item.setImageUrl("https://example.invalid/private-image");
        item.setDescription("Running | shoes\nfor everyday use");
        return item;
    }

    @Test
    void exposesOnlyPublicFieldsAndKeepsOneRowPerProduct() {
        when(products.getPaginatedProducts(0, 20, "price", "asc"))
                .thenReturn(new PageImpl<>(List.of(shoes())));
        String text = catalogue.snapshot();
        assertTrue(text.contains("Sports Shoes | Unknown | 1499.0 | In stock"));
        assertFalse(text.contains("private-image"));
        assertFalse(text.contains("437"));
        assertEquals(3L, text.lines().count());
        assertEquals(4L, text.lines().skip(2).findFirst().orElseThrow()
                .chars().filter(c -> c == '|').count());
    }

    @Test
    void readsStockAndPriceAgainOnEachRequest() {
        Product item = shoes();
        when(products.getPaginatedProducts(0, 20, "price", "asc"))
                .thenReturn(new PageImpl<>(List.of(item)));
        assertTrue(catalogue.snapshot().contains("In stock"));
        item.setStockQuantity(0);
        item.setPrice(1199.0);
        assertTrue(catalogue.snapshot().contains("1199.0 | Out of stock"));
        verify(products, times(2)).getPaginatedProducts(0, 20, "price", "asc");
    }

    @Test
    void labelsPartialResults() {
        when(products.getPaginatedProducts(0, 20, "price", "asc"))
                .thenReturn(new PageImpl<>(List.of(shoes()), PageRequest.of(0, 20), 21));
        assertTrue(catalogue.snapshot().startsWith("Partial catalogue"));
    }

    @Test
    void handlesEmptyCatalogue() {
        when(products.getPaginatedProducts(0, 20, "price", "asc")).thenReturn(Page.empty());
        assertTrue(catalogue.snapshot().startsWith("Catalogue empty"));
    }
}
