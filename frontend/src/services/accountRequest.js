const base = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api"
).replace(/\/$/, "");
export async function accountRequest(
  path,
  token,
  body,
  method = body ? "POST" : "GET",
) {
  const headers = {};
  if (token) headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(base + path, {
    method,
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(path === "/ai/chat" ? 40000 : 20000),
  });
  if (!response.ok) {
    const messages = {
      400:
        path === "/users/register"
          ? "Check your details, including the phone number and password."
          : "Check your entries and cart contents.",
      401: token
        ? "Session expired. Please sign in again."
        : "Invalid email or password.",
      403: "Your account cannot perform this action.",
      404: "This item is no longer available. Refresh your cart.",
      409:
        path === "/users/register"
          ? "Email already registered. Please sign in."
          : "Stock or availability changed. Please review your cart.",
    };
    const error = new Error(
      messages[response.status] || "Request failed. Please try again.",
    );
    error.status = response.status;
    throw error;
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
