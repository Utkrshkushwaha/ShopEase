package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.service.ProductService;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Product Management",
     description = "Browse, search, filter and manage products")
@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductService productService;

    public ProductController(ProductService productService){
        this.productService = productService;
    }
    @GetMapping
    public List<Product> getAllProducts(){
        return productService.getAllProducts();
    }
    @PostMapping
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public Product addProduct(@RequestBody Product product) {
    return productService.addProduct(product);
}
   
    @GetMapping("/{id}")
    public Product getProductById(@PathVariable("id") Long id){
        return productService.getProductById(id);
    }
    @PutMapping("/{id}")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public Product updateProduct(
        @PathVariable("id") Long id,
        @RequestBody Product product) {

    return productService.updateProduct(id, product);
}
   @DeleteMapping("/{id}")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public void deleteProduct(@PathVariable("id") Long id) {

    productService.deleteProduct(id);
}
   @GetMapping("/category/{categoryId}")
public List<Product> getProductsByCategory(
        @PathVariable Long categoryId) {

    return productService.getProductsByCategory(categoryId);
}

@GetMapping("/search")
public List<Product> searchProducts(
        @RequestParam("keyword") String keyword) {

    return productService.searchProducts(keyword);
}
@GetMapping("/page")
public Page<Product> getPaginatedProducts(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String direction) {

    return productService.getPaginatedProducts(
            page, size, sortBy, direction);
}
@GetMapping("/search/page")
public Page<Product> searchProductsPaginated(
        @RequestParam("keyword") String keyword,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String direction) {

    return productService.searchProducts(
            keyword, page, size, sortBy, direction);
}
@GetMapping("/category/{categoryId}/page")
public Page<Product> getCategoryProductsPaginated(
        @PathVariable("categoryId") Long categoryId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String direction) {

    return productService.getProductsByCategory(
            categoryId, page, size, sortBy, direction);
}
}
