import { apiGet } from "../../services/api";

export function getAllCategories(signal) {
  return apiGet("/categories", signal);
}