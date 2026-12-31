package com.utkrsh.shopease.repository;

import com.utkrsh.shopease.entity.Product;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface ProductRepository
        extends JpaRepository<Product, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(
            @Param("id") Long id);

            List<Product> findByCategoryId(Long categoryId);
            List<Product> findByNameContainingIgnoreCase(String keyword);
           Page<Product> findByNameContainingIgnoreCase(
        String keyword, Pageable pageable);

Page<Product> findByCategoryId(
        Long categoryId, Pageable pageable); 
}
