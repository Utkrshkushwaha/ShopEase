import { apiGet } from "../../services/api";

export function getAllProducts(signal) {
  return apiGet("/products", signal);
}

export function searchProducts(keyword, signal) {
  return apiGet(
    `/products/search?keyword=${encodeURIComponent(keyword)}`,
    signal
  );
}

export function getProductsByCategory(categoryId, signal) {
  return apiGet(
    `/products/category/${categoryId}`,
    signal
  );
}