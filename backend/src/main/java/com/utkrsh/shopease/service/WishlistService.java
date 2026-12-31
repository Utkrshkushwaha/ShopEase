package com.utkrsh.shopease.service;

import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.entity.WishlistItem;
import com.utkrsh.shopease.repository.ProductRepository;
import com.utkrsh.shopease.repository.WishlistRepository;
import java.util.List;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WishlistService {

    private final WishlistRepository wishlist;
    private final ProductRepository products;
    private final EntityManager entityManager;

    public WishlistService(
            WishlistRepository wishlist,
            ProductRepository products,
            EntityManager entityManager) {

        this.wishlist = wishlist;
        this.products = products;
        this.entityManager = entityManager;
    }

    private User lockUser(Long userId) {

        User user = entityManager.find(
            User.class, userId,
            LockModeType.PESSIMISTIC_WRITE);

        if (user == null) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "User not found");
        }

        return user;
    }

    @Transactional(readOnly = true)
    public List<Long> getWishlist(Long userId) {
        return wishlist.findProductIds(userId);
    }

    @Transactional
    public List<Long> add(Long userId, Long productId) {

        User user = lockUser(userId);

        Product product = products.findById(productId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Product not found"));

        if (!wishlist.existsByUserIdAndProductId(
                userId, productId)) {

            wishlist.save(new WishlistItem(user, product));
        }

        return wishlist.findProductIds(userId);
    }

    @Transactional
    public List<Long> remove(Long userId, Long productId) {

        lockUser(userId);

        wishlist.deleteByUserIdAndProductId(
            userId, productId);

        return wishlist.findProductIds(userId);
    }
}