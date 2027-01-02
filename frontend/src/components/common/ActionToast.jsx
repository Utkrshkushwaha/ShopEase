import { CircleCheck, X } from "lucide-react";
import "./actionToast.css";

export default function ActionToast({ toast, dismissToast, viewCartFromToast, aboveWishlist = false }) {
  return (
    <div className={"shop-action-toast" + (toast ? "" : " is-empty") + (aboveWishlist ? " above-wishlist" : "")}>
      {toast && <CircleCheck size={22} aria-hidden="true" />}
      <div className="toast-copy">
        <span role="status" aria-live="polite" aria-atomic="true">{toast?.text || ""}</span>
        {toast?.action === "cart" && viewCartFromToast && (
          <button type="button" className="toast-view-cart" onClick={viewCartFromToast}>
            View cart
          </button>
        )}
      </div>
      {toast && (
        <button type="button" aria-label="Dismiss notification" onClick={dismissToast}>
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
