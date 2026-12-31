package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Product;
import java.math.BigDecimal;
import java.util.StringJoiner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AiCatalogue {

    private static final int LIMIT = 20;
    private final ProductService products;

    public AiCatalogue(ProductService products) {
        this.products = products;
    }

    // Finish the database read before making the external HTTP request.
    @Transactional(readOnly = true)
    public String snapshot() {
        var page = products.getPaginatedProducts(0, LIMIT, "price", "asc");
        if (page.isEmpty()) {
            return "Catalogue empty. No products are currently listed.";
        }

        StringJoiner rows = new StringJoiner("\n");
        rows.add(page.hasNext()
                ? "Partial catalogue. Only the first 20 products by ascending price are shown."
                : "Complete catalogue at the time of this request.");
        rows.add("Name | Category | Price INR | Availability | Description");

        for (Product product : page.getContent()) {
            var category = product.getCategory();
            Double price = product.getPrice();
            Integer stock = product.getStockQuantity();
            String availability = stock == null ? "Unknown"
                    : stock > 0 ? "In stock" : "Out of stock";

            rows.add(String.join(" | ",
                    field(product.getName(), 120),
                    field(category == null ? null : category.getName(), 80),
                    price != null && Double.isFinite(price) && price > 0
                            ? BigDecimal.valueOf(price).toPlainString() : "Unknown",
                    availability,
                    field(product.getDescription(), 200)));
        }
        return rows.toString();
    }

    private static String field(String value, int limit) {
        if (value == null || value.isBlank()) return "Unknown";
        String clean = value.replace('|', ' ')
                .replaceAll("[\\p{Cc}\\p{Zl}\\p{Zp}]+", " ").strip();
        if (clean.isEmpty()) return "Unknown";
        return clean.codePointCount(0, clean.length()) <= limit ? clean
                : clean.substring(0, clean.offsetByCodePoints(0, limit)) + "...";
    }
}
