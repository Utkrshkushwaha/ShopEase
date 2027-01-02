import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { accountRequest } from "../../services/accountRequest";
import { adminSession, claimsOf, clearSession, readSession, saveSession } from "./session";
import { catalogUrl, closeDestination, entryState, internalUrl, orderPath, panelPaths, parseRoute } from "../../routes/shopRoutes";

function sameCart(a, b) {
  return a?.totalAmount === b.totalAmount &&
    a.items.length === b.items.length &&
    a.items.every((i) => b.items.some((j) =>
      i.productId === j.productId && i.quantity === j.quantity && i.subtotal === j.subtotal));
}

function validCart(value) {
  if (!Array.isArray(value?.items) || value.totalAmount == null)
    throw new Error("Unexpected cart response");
  return value;
}

function validProfile(value) {
  if (typeof value?.name !== "string" || typeof value.email !== "string")
    throw new Error("Unexpected profile response");
  return value;
}

function validDetail(value, id) {
  if (Number(value?.order?.orderId) !== id || !Array.isArray(value.items))
    throw new Error("Unexpected order response");
  return value;
}

export default function useShopping(refreshProducts) {
  const navigate = useNavigate();
  const location = useLocation();
  const route = parseRoute(location.pathname);
  const [token, setToken] = useState(readSession);
  const [verifiedToken, setVerifiedToken] = useState("");
  const [profile, setProfile] = useState(null);
  const [cart, setCart] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState(null);
  const notify = useCallback((text, action = null) => setToast({ text, action }), []);
  const dismissToast = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const [email, setEmail] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [readResult, setReadResult] = useState(null);
  const [attempt, retry] = useState(0);
  const lock = useRef(false);
  const redirectingToLogin = useRef(false);
  const signedIn = Boolean(token && verifiedToken === token);
  const restoring = Boolean(token && !signedIn);
  const isAdmin = signedIn && adminSession(token);
  const latest = useRef({ location, token, navigate });
  useEffect(() => {
    latest.current = { location, token, navigate };
  }, [location, token, navigate]);

  function reset() {
    redirectingToLogin.current = true;
    latest.current.token = "";
    clearSession();
    dismissToast();
    setToken("");
    setVerifiedToken("");
    setProfile(null);
    setCart(null);
    setEmail("");
    setReceipt(null);
    setReadResult(null);
  }

  // Expiry may be reported by a request that started on a different page.
  const expireRef = useRef(null);
  const expire = useCallback(() => expireRef.current?.(token), [token]);
  useEffect(() => {
    expireRef.current = (expiredToken, note = "Session expired. Please sign in again.") => {
      const current = latest.current;
      if (!expiredToken || current.token !== expiredToken) return;
      reset();
      const target = current.location.pathname + current.location.search;
      current.navigate("/login", {
        replace: true,
        state: {
          background: catalogUrl(current.location),
          from: catalogUrl(current.location),
          intent: parseRoute(current.location.pathname).auth ? "/" : target,
        },
      });
      setMessage(note);
    };
  });

  // Validate a stored token with Spring Boot before allowing private screens.
  useEffect(() => {
    if (!restoring) return;
    let live = true;
    async function restore() {
      try {
        const user = validProfile(await accountRequest("/users/profile", token));
        let fresh = null;
        try {
          fresh = validCart(await accountRequest("/cart", token));
        } catch (error) {
          if (error.status === 401) throw error;
        }
        if (!live) return;
        setProfile(user);
        setEmail(user.email);
        setCart(fresh);
        setVerifiedToken(token);
      } catch (error) {
        if (live) expireRef.current?.(token, error.status === 401
          ? "Session expired. Please sign in again."
          : "Could not restore your session. Sign in again when connected.");
      }
    }
    restore();
    return () => { live = false; };
  }, [restoring, token]);

  useEffect(() => {
    if (!signedIn) return;
    const exp = claimsOf(token)?.exp;
    if (typeof exp !== "number") return;
    let timer;
    function check() {
      const remaining = exp * 1000 - Date.now();
      if (remaining <= 0) expireRef.current?.(token);
      else timer = setTimeout(check, Math.min(remaining, 2147483647));
    }
    check();
    return () => clearTimeout(timer);
  }, [signedIn, token]);

  // Redirect guests, preserving the requested private destination for login.
  useEffect(() => {
    if (!route.protected) {
      redirectingToLogin.current = false;
      return;
    }
    if (redirectingToLogin.current || signedIn || restoring || busy) return;
    navigate("/login", {
      replace: true,
      state: {
        ...(location.state || {}),
        background: catalogUrl(location),
        intent: location.pathname + location.search,
      },
    });
  }, [route.protected, signedIn, restoring, busy, location, navigate]);

  function go(path, options = {}) {
    if (latest.current.location.key !== location.key) return;
    if (path === location.pathname + location.search) return;
    navigate(path, { state: entryState(location), ...options });
  }

  function askLogin(intent) {
    go("/login", {
      state: { ...entryState(location), intent },
    });
  }

  function close() {
    if (lock.current) return;
    setMessage("");
    const destination = closeDestination(location, signedIn);
    if (destination.back) navigate(-1);
    else navigate(destination.url, { replace: true, state: destination.state });
  }

  function open(next) {
    if (lock.current) return;
    setMessage("");
    if (next == null) { close(); return; }
    const path = typeof next === "object"
      ? `/product/${next.id}`
      : next === "details" ? orderPath(route.id)
      : next === "confirmCancel" ? orderPath(route.id, "/cancel")
      : panelPaths[next];
    if (!path) return;
    const target = parseRoute(path);
    if (target.protected && !signedIn) return askLogin(path);
    if (target.panel === "admin" && !isAdmin) return;
    if (route.auth && target.auth) {
      go(path, { replace: true, state: location.state });
    } else if (path === location.state?.from && location.state?.canGoBack) {
      navigate(-1);
    } else {
      go(path);
    }
  }

  function viewCartFromToast() {
    if (!signedIn || lock.current) return;
    dismissToast();
    open("cart");
  }

  // Read-only data follows the route; opening a URL never performs a mutation.
  const panel = route.panel;
  const resource = ["cart", "checkout"].includes(panel) ? "/cart"
    : panel === "history" ? "/orders/history"
    : ["details", "confirmCancel", "success"].includes(panel) ? "/orders/" + route.id
    : panel === "account" && !profile ? "/users/profile" : null;
  const readKey = resource && signedIn ? location.key + "|" + token + "|" + resource + "|" + attempt : null;
  const result = readKey && readResult?.key === readKey ? readResult : null;
  useEffect(() => {
    if (!readKey || !resource || busy || readResult?.key === readKey) return;
    let live = true;
    async function load() {
      try {
        let data = await accountRequest(resource, token);
        if (resource === "/cart") data = validCart(data);
        else if (resource === "/users/profile") data = validProfile(data);
        else if (resource === "/orders/history") {
          if (!Array.isArray(data)) throw new Error("Unexpected order history");
        } else data = validDetail(data, route.id);
        if (!live) return;
        if (resource === "/cart") setCart(data);
        if (resource === "/users/profile") setProfile(data);
        setReadResult({ key: readKey, data });
      } catch (error) {
        if (!live) return;
        if (error.status === 401) return expireRef.current?.(token);
        if (resource === "/cart") setCart(null);
        setReadResult({ key: readKey, error: error.message || "Could not load this page." });
      }
    }
    load();
    return () => { live = false; };
  }, [readKey, resource, token, busy, readResult?.key, route.id]);

  const loading = Boolean(readKey && !result);
  const readError = result?.error;
  const detail = ["details", "confirmCancel", "success"].includes(panel) ? result?.data : null;
  const history = panel === "history" ? result?.data || [] : [];
  const order = panel === "success" ? detail?.order ||
    (Number(receipt?.orderId) === route.id ? receipt : null) : null;

  async function act(action, data) {
    if (lock.current) return;
    if (action === "logout") {
      reset();
      setMessage("");
      notify("Signed out successfully");
      navigate("/login", { replace: true, state: { background: "/", from: "/" } });
      return;
    }
    if (!signedIn && !["login", "register"].includes(action)) {
      if (restoring) return;
      return askLogin(action === "cart" ? "/cart"
        : action === "history" ? "/orders"
        : action === "details" ? orderPath(data)
        : location.pathname + location.search);
    }
    setMessage("");
    if (action === "history") return open("history");
    if (action === "details") return go(orderPath(data));
    if (action === "cart") {
      if (panel === "cart") retry((v) => v + 1);
      else open("cart");
      return;
    }
    if (action === "profile") { retry((v) => v + 1); return; }
    lock.current = true;
    dismissToast();
    setBusy(true);
    let changed = false;
    let placing = false;
    let key = token;
    try {
      if (action === "register") {
        await accountRequest("/users/register", "", data);
        setEmail(data.email);
        go("/login", { replace: true, state: location.state });
        setMessage("Account created. Sign in to continue.");
        notify("Welcome to ShopEase!");
      } else if (action === "login") {
        key = await accountRequest("/users/login", "", data);
        if (typeof key !== "string" || key.split(".").length !== 3)
          throw new Error("Invalid sign-in response");
        const user = validProfile(await accountRequest("/users/profile", key));
        let fresh = null;
        try {
          fresh = validCart(await accountRequest("/cart", key));
        } catch (error) {
          if (error.status === 401) throw error;
        }
        saveSession(key);
        setProfile(user);
        setEmail(user.email);
        setCart(fresh);
        setVerifiedToken(key);
        setToken(key);
        const firstName = user.name.trim().split(/\s+/)[0];
        notify(firstName ? `Welcome back, ${firstName}!` : "Welcome back!");
        const target = internalUrl(location.state?.intent || location.state?.from);
        if (latest.current.location.key === location.key) {
          if (!parseRoute(target.split("?")[0]).auth &&
              target === location.state?.from && location.state?.canGoBack) {
            navigate(-1);
          } else {
            const state = { ...(location.state || {}) };
            delete state.intent;
            navigate(parseRoute(target.split("?")[0]).auth ? "/" : target, {
              replace: true, state,
            });
          }
        }
      } else if (action === "changePassword") {
        await accountRequest("/users/change-password", key, data, "PUT");
        reset();
        navigate("/login", { replace: true, state: { background: "/", from: "/" } });
        setMessage("Password changed. Sign in again with your new password.");
        notify("Password changed successfully");
      } else if (action === "saveProfile") {
        setProfile(validProfile(await accountRequest("/users/profile", key, data, "PUT")));
        notify("Profile updated successfully");
        return true;
      } else if (action === "cancel") {
        if (panel !== "confirmCancel" || !["PLACED", "CONFIRMED"].includes(detail?.order?.status)) return;
        const updated = await accountRequest(orderPath(route.id, "/cancel"), key, undefined, "PUT");
        if (updated?.status !== "CANCELLED" || Number(updated.orderId) !== route.id) throw new Error();
        setMessage("Order cancelled.");
        refreshProducts();
        // Replace the confirmation so Back cannot reopen it after success.
        go(orderPath(route.id), { replace: true, state: location.state?.previousState || null });
        retry((v) => v + 1);
      } else if (action === "place") {
        if (panel !== "checkout" || !cart?.items.length || !data.trim()) return;
        const fresh = validCart(await accountRequest("/cart", key));
        setCart(fresh);
        if (!sameCart(cart, fresh)) {
          go("/cart", { replace: true, state: location.state?.previousState || null });
          setMessage("Your cart changed. Review the updated total before checkout.");
          return;
        }
        placing = true;
        const placed = await accountRequest("/orders/place", key, { shippingAddress: data.trim() });
        if (!placed?.orderId || placed.totalAmount == null) throw new Error("Order could not be verified");
        notify("Order placed successfully");
        setReceipt(placed);
        setCart({ items: [], totalAmount: 0 });
        go(orderPath(placed.orderId, "/success"), {
          replace: true,
          state: { background: catalogUrl(location), from: catalogUrl(location) },
        });
        refreshProducts();
      } else if (["add", "update", "remove"].includes(action)) {
        if (action === "add") await accountRequest("/cart/add", key, {
          productId: data.id, quantity: data.quantity ?? 1,
        });
        if (action === "update") await accountRequest("/cart/update", key, data, "PUT");
        if (action === "remove") await accountRequest("/cart/remove/" + data, key, undefined, "DELETE");
        changed = true;
        setCart(validCart(await accountRequest("/cart", key)));
        if (action === "add") {
          // Keep the current product open; cart navigation is the customer's choice.
          notify("Product added to cart", panel === "cart" ? null : "cart");
        } else {
          if (action === "remove") notify("Product removed");
          if (panel !== "cart") go("/cart");
        }
      }
    } catch (err) {
      if (err.status === 401) {
        if (action === "login" || action === "register") {
          setMessage(err.message);
        } else expireRef.current?.(token, err.message);
        return;
      }
      if (action === "changePassword") {
        setMessage(err.status === 400 ? "Check your current password and the new password requirements."
          : err.status === 429 ? "Too many attempts. Please wait before trying again."
          : "Change unconfirmed. Try signing in again before retrying.");
        return;
      }
      if (action === "saveProfile") {
        setMessage(err.status === 400 ? "Check your name, phone and address."
          : "Save unconfirmed. Check your connection and retry.");
        return false;
      }
      if (action === "cancel") {
        setMessage(err.status === 409 ? "This order can no longer be cancelled. Check its latest status."
          : "Cancellation unconfirmed. Check the order before trying again.");
        go(orderPath(route.id), { replace: true, state: location.state?.previousState || null });
        retry((v) => v + 1);
        return;
      }
      if (placing && (!err.status || err.status >= 500)) {
        setCart(null);
        go("/orders", { replace: true, state: { background: catalogUrl(location), from: catalogUrl(location) } });
        setMessage("Order status unknown. Check your order history before placing another order.");
        return;
      }
      if (action === "add" && (changed || !err.status || err.status >= 500)) {
        // Preserve the last verified cart count until the customer opens their cart.
        // Do not redirect or suggest repeating a potentially completed mutation.
        setMessage("Could not confirm your updated cart. Check the cart before trying again.");
        return;
      }
      if (changed || (!err.status && ["update", "remove"].includes(action))) {
        setCart(null);
        if (panel !== "cart") go("/cart");
        else retry((v) => v + 1);
      }
      setMessage(changed ? "Cart updated. Refresh to see the latest total."
        : err.status ? err.message : "Connection interrupted. Check your server and refresh.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return {
    route, profile, panel, cart, busy, message, toast, notify, dismissToast, viewCartFromToast, act, open, close, order, email, history, detail,
    loading, readError, retryRead: () => retry((v) => v + 1),
    restoring, signedIn, token: signedIn ? token : "",
    expire,
    admin: isAdmin ? {
      request: (path, body, method) => accountRequest(path, token, body, method),
      expire,
      refreshProducts,
    } : null,
  };
}
