import ActionToast from "../../components/common/ActionToast";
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
  toast, notify, dismissToast, viewCartFromToast,
  busy,
  act,
  close,
  open,
  email,
  order,
  admin,
  history,
  detail,
  route, loading, readError, retryRead,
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
    return <AdminDashboard adminRoute={route} onProfile={() => open("account")} onSignOut={() => act("logout")} api={admin} close={close} toast={toast} dismissToast={dismissToast} viewCartFromToast={viewCartFromToast} />;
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
                admin: "Admin dashboard",
              }[panel]}
        </h2>
        <button aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      {panel === "admin" && !admin && (
        <div role="alert"><p>Access is restricted to administrators.</p>
          <button className="pill" onClick={close}>Back to store</button>
        </div>
      )}
      {loading && !order && <p role="status">Loading…</p>}
      {readError && !order && (
        <div role="alert">
          <p>{readError}</p>
          <button className="switch" onClick={retryRead}>Retry</button>
        </div>
      )}
      {p && <ProductDetail {...{ p, busy, act, signedIn }} />}
      {panel === "recovery" && (
        <PasswordRecovery email={email} open={open} notify={notify} dismissToast={dismissToast} />
      )}
      {["login", "register"].includes(panel) && (
        <AccountForm
          key={panel}
          register={panel === "register"}
          {...{ email, act, busy, open }}
        />
      )}
      {panel === "changePassword" && <ChangePassword {...{email, busy, act, open}} />}
      {panel === "account" && !loading && !readError && (
        <CustomerProfile {...{profile, email, act, open, busy, showWishlist, admin}} />
      )}
      {panel === "cart" && !loading && !readError && (
        <CartView products={products} {...{ cart, act, open, busy, close }} />
      )}
      {panel === "checkout" && !loading && !readError && !cart?.items?.length && (
        <div><p>Your cart is empty. Add products before checkout.</p>
          <button className="pill" onClick={() => open("cart")}>View cart</button>
        </div>
      )}
      {((panel === "success" && order) ||
        (panel === "checkout" && !loading && !readError && cart?.items?.length > 0)) && (
        <Checkout
          {...{ products, address, setAddress }}
          {...{ cart, order, act, open, busy, close }}
        />
      )}
      {!loading && !readError &&
        (panel === "history" || (["details", "confirmCancel"].includes(panel) && detail)) && (
        <Orders {...{ history, detail, panel, busy, act, open }} />
      )}
      {panel === "success" && order && (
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
      <ActionToast {...{toast, dismissToast, viewCartFromToast: panel === "cart" ? undefined : viewCartFromToast}} />
    </dialog>
  );
}

