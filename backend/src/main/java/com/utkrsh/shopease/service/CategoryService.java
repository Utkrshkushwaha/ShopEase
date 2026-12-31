package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Category;
import com.utkrsh.shopease.media.CatalogImages;
import com.utkrsh.shopease.repository.CategoryRepository;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CategoryService {
    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager db;


    private final CategoryRepository categoryRepository;

    public CategoryService(
            CategoryRepository categoryRepository) {

        this.categoryRepository = categoryRepository;
    }

    @org.springframework.transaction.annotation.Transactional
    public Category createCategory(Category category) {

        if (category.getName() == null ||
                category.getName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category name is required");
        }

        String name = category.getName().trim();

        if (categoryRepository.existsByNameIgnoreCase(name)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Category already exists");
        }

        category.setImageUrl(CatalogImages.resolve(db, category.getImageUrl()));
    category.setId(null);
        category.setName(name);

        return categoryRepository.save(category);
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @org.springframework.transaction.annotation.Transactional
    public Category changeImage(Long id, String imageUrl) {
        Category category = categoryRepository.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
        category.setImageUrl(CatalogImages.resolve(db, imageUrl));
        return category;
    }
}