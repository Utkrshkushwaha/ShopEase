import { useRef, useState } from "react";
import { accountRequest } from "../../services/accountRequest";

function sameCart(a, b) {
  return (
    a?.totalAmount === b.totalAmount &&
    a.items.length === b.items.length &&
    a.items.every((i) =>
      b.items.some(
        (j) =>
          i.productId === j.productId &&
          i.quantity === j.quantity &&
          i.subtotal === j.subtotal,
      ),
    )
  );
}

export default function useShopping(refreshProducts) {
  const [panel, setPanel] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState("");
  const [cart, setCart] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [order, setOrder] = useState(null);
  const [email, setEmail] = useState("");
  const [history, setHistory] = useState([]);
  const [detail, setDetail] = useState(null);
  const lock = useRef(false);
  function open(next) {
    if (lock.current) return;
    setMessage("");
    setOrder(null);
    setPanel(next);
  }
  function reset() {
    setProfile(null);
    setHistory([]);
    setDetail(null);
    setToken("");
    setOrder(null);
    setCart(null);
    setEmail("");
  }
  async function act(action, data) {
    if (lock.current) return;
    if (action === "logout") {
      reset();
      open(null);
      return;
    }
    if (!token && !["login", "register"].includes(action)) return open("login");
    lock.current = true;
    setBusy(true);
    setMessage("");
    let key = token;
    let changed = false,
      placing = false;
    async function loadCart() {
      const fresh = await accountRequest("/cart", key);
      if (!Array.isArray(fresh?.items) || fresh.totalAmount == null)
        throw new Error("Unexpected cart response");
      setCart(fresh);
      return fresh;
    }
    try {
      if (action === "changePassword") {
        await accountRequest("/users/change-password", key, data, "PUT");
        reset();
        setPanel("login");
        setMessage("Password changed. Sign in again with your new password.");
        return;
      }
      if (action === "profile" || action === "saveProfile") {
        const saving = action === "saveProfile";
        const result = await accountRequest("/users/profile", key,
          saving ? data : undefined, saving ? "PUT" : "GET");
        if (typeof result?.email !== "string" || typeof result?.name !== "string") throw new Error();
        setProfile(result);
        return true;
      }
      if (action === "history") {
        const rows = await accountRequest("/orders/history", key);
        if (!Array.isArray(rows)) throw new Error();
        setHistory(rows);
        setPanel("history");
        return;
      }
      if (action === "details") {
        const record = await accountRequest("/orders/" + data, key);
        if (!record?.order?.orderId || !Array.isArray(record.items))
          throw new Error();
        setDetail(record);
        setPanel("details");
        return;
      }
      if (action === "cancel") {
        if (
          panel !== "confirmCancel" ||
          !["PLACED", "CONFIRMED"].includes(detail?.order?.status)
        )
          return;
        const updated = await accountRequest(
          "/orders/" + detail.order.orderId + "/cancel",
          key,
          undefined,
          "PUT",
        );
        if (
          updated?.status !== "CANCELLED" ||
          updated.orderId !== detail.order.orderId
        )
          throw new Error();
        setDetail({ ...detail, order: updated });
        setPanel("details");
        refreshProducts();
        return;
      }
      if (action === "register") {
        await accountRequest("/users/register", "", data);
        setEmail(data.email);
        setPanel("login");
        setMessage("Account created. Sign in to continue.");
        return;
      }
      if (action === "login") {
        key = await accountRequest("/users/login", "", data);
        if (typeof key !== "string" || key.split(".").length !== 3)
          throw new Error("Invalid sign-in response");
        setToken(key);
        try {
          const result = await accountRequest("/users/profile", key);
          if (typeof result?.name === "string" && typeof result.email === "string") setProfile(result);
        } catch (error) {
          if (error.status === 401) throw error;
          setProfile(null);
        }
        setEmail(data.email);
        setPanel(null);
        try {
          await loadCart();
        } catch (error) {
          if (error.status === 401) throw error;
          setCart(null);
        }
        return;
      }
      if (action === "place") {
        if (!cart?.items.length || !data.trim()) return;
        const fresh = await loadCart();
        if (!sameCart(cart, fresh)) {
          setPanel("cart");
          setMessage(
            "Your cart changed. Review the updated total before checkout.",
          );
          return;
        }
        placing = true;
        const result = await accountRequest("/orders/place", key, {
          shippingAddress: data.trim(),
        });
        if (!result?.orderId || result.totalAmount == null)
          throw new Error("Order could not be verified");
        setOrder(result);
        setCart({ items: [], totalAmount: 0 });
        setPanel("success");
        refreshProducts();
        return;
      }
      if (action === "add" || action === "update" || action === "remove") {
        if (action === "add")
          await accountRequest("/cart/add", key, {
            productId: data.id,
            quantity: data.quantity ?? 1,
          });
        if (action === "update")
          await accountRequest("/cart/update", key, data, "PUT");
        if (action === "remove")
          await accountRequest(
            "/cart/remove/" + data,
            key,
            undefined,
            "DELETE",
          );
        changed = true;
      }
      setPanel("cart");
      await loadCart();
    } catch (err) {
      if (err.status === 401) {
        reset();
        setPanel("login");
        setMessage(err.message);
        return;
      }
      if (action === "changePassword") {
        setMessage(err.status === 400 ? "Check your current password and the new password requirements." :
          err.status === 429 ? "Too many attempts. Please wait before trying again." :
          "Change unconfirmed. Try signing in again before retrying.");
        return;
      }
      if (action === "saveProfile" || action === "profile") {
        setMessage(err.status === 400 ? "Check your name, phone and address." :
          action === "profile" ? "Could not load your profile. Please retry." : "Save unconfirmed. Check your connection and retry.");
        return false;
      }
      if (action === "cancel") {
        setPanel("account");
        setMessage(
          err.status === 409
            ? "This order can no longer be cancelled. Open My orders to see its latest status."
            : "Cancellation unconfirmed. Check My orders before trying again.",
        );
        return;
      }
      if (placing && (!err.status || err.status >= 500)) {
        setCart(null);
        setPanel("cart");
        setMessage(
          "Order status unknown. Check your order history before placing another order.",
        );
        return;
      }
      if (
        changed ||
        action === "cart" ||
        action === "place" ||
        (!err.status && ["update", "remove", "add"].includes(action))
      ) {
        setCart(null);
        setPanel("cart");
      }
      setMessage(
        changed
          ? "Cart updated. Refresh to see the latest total."
          : err.status
            ? err.message
            : "Connection interrupted. Check your server and refresh.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    profile,
    panel,
    cart,
    busy,
    message,
    act,
    open,
    order,
    email,
    history,
    detail,
    // Spring Security authorizes the requests. The claim only controls menu visibility.
    admin: adminSession(token)
      ? {
          request: (path, body, method) =>
            accountRequest(path, token, body, method),
          expire: () => {
            reset();
            setPanel("login");
            setMessage("Session expired. Please sign in again.");
          },
          refreshProducts,
        }
      : null,
    token, signedIn: Boolean(token),
  };
}

function adminSession(token) {
  if (!token) return false;
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(encoded));
    return [
      claims.role,
      ...(Array.isArray(claims.roles) ? claims.roles : []),
    ].some((r) => r === "ADMIN" || r === "ROLE_ADMIN");
  } catch {
    return false;
  }
}
