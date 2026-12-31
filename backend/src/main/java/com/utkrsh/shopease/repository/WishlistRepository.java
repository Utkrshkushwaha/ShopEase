package com.utkrsh.shopease.repository;

import com.utkrsh.shopease.entity.WishlistItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WishlistRepository
        extends JpaRepository<WishlistItem, Long> {

    @Query("""
        SELECT w.product.id FROM WishlistItem w
        WHERE w.user.id = :userId
        ORDER BY w.id DESC
    """)
    List<Long> findProductIds(@Param("userId") Long userId);

    boolean existsByUserIdAndProductId(
        Long userId, Long productId);

    void deleteByUserIdAndProductId(
        Long userId, Long productId);
}