const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api";

export async function apiGet(endpoint, signal) {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    { signal }
  );

  if (!response.ok) {
    throw new Error(
      `Request failed with status ${response.status}`
    );
  }

  return response.json();
}