// Optional local test-account mode for the existing Bearer-token API.
// Public deployments keep credentials in memory; secure refresh persistence
// requires backend HttpOnly cookies or a backend-for-frontend.
const KEY = "shopease.session";
const localDemo = () =>
  import.meta.env.VITE_DEV_PERSIST_SESSION === "true" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

export function claimsOf(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

export function readSession() {
  try {
    if (!localDemo()) { clearSession(); return ""; }
    const token = sessionStorage.getItem(KEY) || "";
    const exp = claimsOf(token)?.exp;
    if (typeof exp !== "number" || exp * 1000 <= Date.now()) {
      clearSession();
      return "";
    }
    return token;
  } catch {
    return "";
  }
}

export function saveSession(token) {
  try {
    if (!localDemo()) { clearSession(); return; }
    const exp = claimsOf(token)?.exp;
    if (typeof exp === "number" && exp * 1000 > Date.now())
      sessionStorage.setItem(KEY, token);
    else clearSession();
  } catch {
    // Browsers that prohibit storage still support memory-only login.
  }
}

export function clearSession() {
  try { sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}

export function adminSession(token) {
  const claims = claimsOf(token);
  return Boolean(claims && [
    claims.role,
    ...(Array.isArray(claims.roles) ? claims.roles : []),
  ].some((role) => role === "ADMIN" || role === "ROLE_ADMIN"));
}
