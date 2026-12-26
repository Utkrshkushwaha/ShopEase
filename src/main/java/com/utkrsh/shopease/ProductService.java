package com.utkrsh.shopease;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
@Service
public class ProductService {
    private final ProductRepository productRepository;
    public ProductService(ProductRepository productRepository){
        this.productRepository = productRepository;
    }

    public Product addProduct(Product product){
        return productRepository.save(product);
    }
    public List<Product> getAllProducts(){
        return productRepository.findAll();
    }
    public Product getProductById(Long id){
        return productRepository.findById(id).orElseThrow(() -> new RuntimeException("Product not found"));
    }
    public Product updateProduct(Long id, Product productDetails){
        Product existingProduct = getProductById(id);
        existingProduct.setName(productDetails.getName());
        existingProduct.setDescription(productDetails.getDescription());
        existingProduct.setPrice(productDetails.getPrice());
        existingProduct.setStockQuantity(productDetails.getStockQuantity());
        return productRepository.save(existingProduct);
    }
    public void deleteProduct(Long id){
        getProductById(id);
        productRepository.deleteById(id);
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
