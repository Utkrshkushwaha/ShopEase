import ChangePassword from "../account/ChangePassword";
import CustomerProfile from "../account/CustomerProfile";
import PasswordRecovery from "../auth/PasswordRecovery";
import ProductDetail from "./ProductDetail";
import "./shoppingFlow.css";
import { useState } from "react";
import AdminDashboard from "../admin/AdminDashboard";
import Orders from "../orders/Orders";
import AccountForm from "../auth/AccountForm";
import CartView from "./CartView";
import Checkout from "../orders/Checkout";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export default function ShoppingPanel({
  profile, showWishlist,
  signedIn,
  products,
  panel,
  cart,
  message,
  busy,
  act,
  close,
  open,
  email,
  order,
  admin,
  history,
  detail,
}) {
  const dialog = useRef(null);
  const adminView = panel === "admin" && Boolean(admin);
  useEffect(() => {
    if (adminView) return;
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, [adminView]);
  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [panel]);
  const p = typeof panel === "object" ? panel : null;
  const [draftAddress, setAddress] = useState(null);
  const address = draftAddress ?? profile?.address ?? "";
  const drawer = ["cart", "checkout", "success"].includes(panel);
  if (panel === "admin" && admin)
    return <AdminDashboard onProfile={() => open("account")} onSignOut={() => act("logout")} api={admin} close={close} />;
  return (
    <dialog
      ref={dialog}
      className={
        p ? "shop-flow focus-view" : drawer ? "shop-flow bag-view" : undefined
      }
      aria-labelledby={p ? "product-name" : "panelTitle"}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="line">
        <h2 id="panelTitle">
          {p
            ? "Product details"
            : {
                history: "My orders",
                details: "Order details",
                confirmCancel: "Cancel order?",
                cart: "Your cart",
                login: "Welcome back!",
                recovery: "Password recovery",
                account: "Your account",
                changePassword: "Change password",
                register: "Create your account",
                checkout: "Review your order",
                success: "Order placed",
              }[panel]}
        </h2>
        <button aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      {p && <ProductDetail {...{ p, busy, act, signedIn }} />}
      {panel === "recovery" && (
        <PasswordRecovery email={email} open={open} />
      )}
      {["login", "register"].includes(panel) && (
        <AccountForm
          key={panel}
          register={panel === "register"}
          {...{ email, act, busy, open }}
        />
      )}
      {panel === "changePassword" && <ChangePassword {...{email, busy, act, open}} />}
      {panel === "account" && (
        <CustomerProfile {...{profile, email, act, open, busy, showWishlist, admin}} />
      )}
      {panel === "cart" && (
        <CartView products={products} {...{ cart, act, open, busy, close }} />
      )}
      {["success", "checkout"].includes(panel) && (
        <Checkout
          {...{ products, address, setAddress }}
          {...{ cart, order, act, open, busy, close }}
        />
      )}
      {["history", "details", "confirmCancel"].includes(panel) && (
        <Orders {...{ history, detail, panel, busy, act, open }} />
      )}
      {panel === "success" && (
        <button
          className="switch"
          disabled={busy}
          onClick={() => act("details", order.orderId)}
        >
          View order details
        </button>
      )}
      {busy && <p role="status">Please wait…</p>}
      {message && (
        <p
          role="status"
          className={(message.startsWith("Account created") || message.startsWith("Password changed")) ? "placed" : "issue"}
        >
          {message}
        </p>
      )}
    </dialog>
  );
}

