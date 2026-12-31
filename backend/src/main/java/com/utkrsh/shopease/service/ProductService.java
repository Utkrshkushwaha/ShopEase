package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Category;
import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.media.CatalogImages;
import com.utkrsh.shopease.repository.CategoryRepository;
import com.utkrsh.shopease.repository.ProductRepository;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;
@Service
public class ProductService {
    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager db;

   private final ProductRepository productRepository;
private final CategoryRepository categoryRepository;

public ProductService(
        ProductRepository productRepository,
        CategoryRepository categoryRepository) {

    this.productRepository = productRepository;
    this.categoryRepository = categoryRepository;
}
private void validateProduct(Product product) {

    if (product.getName() == null ||
            product.getName().isBlank()) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product name is required");
    }

    if (product.getPrice() == null ||
            !Double.isFinite(product.getPrice()) ||
            product.getPrice() <= 0) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product price must be greater than zero");
    }

    if (product.getStockQuantity() == null ||
            product.getStockQuantity() < 0) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Stock quantity cannot be negative");
    }

    if (product.getCategory() == null ||
            product.getCategory().getId() == null) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Category ID is required");
    }
}
private Category getValidatedCategory(Long categoryId) {

    return categoryRepository.findById(categoryId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Category not found"));
}

    @org.springframework.transaction.annotation.Transactional
    public Product addProduct(Product product) {

    validateProduct(product);

    Category category = getValidatedCategory(
            product.getCategory().getId());

    product.setImageUrl(CatalogImages.resolve(db, product.getImageUrl()));
    product.setId(null);
    product.setName(product.getName().trim());
    product.setCategory(category);

    return productRepository.save(product);
}
    public List<Product> getAllProducts(){
        return productRepository.findAll();
    }
    public Product getProductById(Long id) {

    return productRepository.findById(id)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found"));
}
   @org.springframework.transaction.annotation.Transactional
    public Product updateProduct(
        Long id, Product productDetails) {

    Product existingProduct = getProductById(id);

    validateProduct(productDetails);

    Category category = getValidatedCategory(
            productDetails.getCategory().getId());

    existingProduct.setName(
            productDetails.getName().trim());

    existingProduct.setDescription(
            productDetails.getDescription());

    existingProduct.setPrice(
            productDetails.getPrice());

    existingProduct.setStockQuantity(
            productDetails.getStockQuantity());

    existingProduct.setCategory(category);
    if (productDetails.getImageUrl() != null) {
        existingProduct.setImageUrl(CatalogImages.resolve(db, productDetails.getImageUrl()));
    }

    return productRepository.save(existingProduct);
}
   @Transactional
public void deleteProduct(Long id) {

    Product product = getProductById(id);

    try {
        productRepository.delete(product);
        productRepository.flush();

    } catch (DataIntegrityViolationException ex) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Cannot delete product because of a database constraint",
                ex);
    }
}
    public List<Product> getProductsByCategory(Long categoryId) {

    return productRepository.findByCategoryId(categoryId);
}

public List<Product> searchProducts(String keyword) {

    if (keyword == null || keyword.isBlank()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Search keyword is required");
    }

    return productRepository
            .findByNameContainingIgnoreCase(keyword.trim());
}
private Pageable createPageable(
        int page, int size,
        String sortBy, String direction) {

    if (page < 0 || size < 1 || size > 100) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid page number or page size");
    }

    if (!List.of("id", "name", "price").contains(sortBy)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid sorting field");
    }

    if (!"asc".equalsIgnoreCase(direction) &&
            !"desc".equalsIgnoreCase(direction)) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid sorting direction");
    }

    Sort sort = Sort.by(
            Sort.Direction.fromString(direction),
            sortBy);

    if (!sortBy.equals("id")) {
        sort = sort.and(Sort.by("id"));
    }

    return PageRequest.of(page, size, sort);
}
public Page<Product> getPaginatedProducts(
        int page, int size,
        String sortBy, String direction) {

    Pageable pageable = createPageable(
            page, size, sortBy, direction);

    return productRepository.findAll(pageable);
}

public Page<Product> searchProducts(
        String keyword, int page, int size,
        String sortBy, String direction) {

    if (keyword == null || keyword.isBlank()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Search keyword is required");
    }

    Pageable pageable = createPageable(
            page, size, sortBy, direction);

    return productRepository
            .findByNameContainingIgnoreCase(
                    keyword.trim(), pageable);
}
public Page<Product> getProductsByCategory(
        Long categoryId, int page, int size,
        String sortBy, String direction) {

    Pageable pageable = createPageable(
            page, size, sortBy, direction);

    return productRepository
            .findByCategoryId(categoryId, pageable);
}

}
