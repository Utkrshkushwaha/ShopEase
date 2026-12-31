package com.utkrsh.shopease.media;

import jakarta.persistence.*;

@Entity
@Table(name = "catalog_images")
public class CatalogImage {
    @Id
    @Column(length = 36)
    private String id;

    @Lob
    @Column(nullable = false, columnDefinition = "MEDIUMBLOB")
    private byte[] content;

    protected CatalogImage() {}

    CatalogImage(String id, byte[] content) {
        this.id = id;
        this.content = content;
    }

    byte[] bytes() { return content; }
}
