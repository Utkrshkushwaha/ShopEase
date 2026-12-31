package com.utkrsh.shopease.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "wishlist_items",
    uniqueConstraints = @UniqueConstraint(
        columnNames = {"user_id", "product_id"}
    ))
public class WishlistItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    protected WishlistItem() {}

    public WishlistItem(User user, Product product) {
        this.user = user;
        this.product = product;
    }
}