package com.utkrsh.shopease.controller;

import com.utkrsh.shopease.entity.Category;
import com.utkrsh.shopease.service.CategoryService;
import java.util.List;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Category Management",
     description = "Browse and create product categories")
@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(
            CategoryService categoryService) {

        this.categoryService = categoryService;
    }

    @GetMapping
    public List<Category> getAllCategories() {

        return categoryService.getAllCategories();
    }

   @PostMapping
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth") 
    public ResponseEntity<Category> createCategory(
            @RequestBody Category category) {

        return ResponseEntity.status(201)
                .body(categoryService.createCategory(category));
    }

    public record ImageRequest(String imageUrl) {}

    @PutMapping("/{id}/image")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    public Category changeImage(@PathVariable("id") Long id, @RequestBody ImageRequest request) {
        if (request.imageUrl() == null) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.BAD_REQUEST, "Specify imageUrl or an empty string");
        return categoryService.changeImage(id, request.imageUrl());
    }
}