package com.utkrsh.shopease.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.JoinColumn;
@Entity
 
public class Product {
    @jakarta.persistence.Column(name = "image_url", length = 2048)
    private String imageUrl;

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

   
   private String name;
   private String description;
   private Double price;
   private Integer stockQuantity;
   @ManyToOne
@JoinColumn(name = "category_id")
private Category category;

   public Long getId(){
    return id;
   }
   public void setId(Long id){
    this.id = id;
   }

   @Id 

   @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    public String getName(){
        return name;
    }

    public void setName(String name){
        this.name = name;
    }

    public String getDescription(){
        return description;
    }

    public void setDescription(String description){
        this.description = description;
    }

    public Double getPrice(){
        return price;
    }

    public void setPrice(Double price){
        this.price = price;
    }

    public Integer getStockQuantity(){
        return stockQuantity;
    }

    public void setStockQuantity(Integer stockQuantity){
        this.stockQuantity = stockQuantity;
    }
    public Category getCategory() {
    return category;
}

public void setCategory(Category category) {
    this.category = category;
}

}
