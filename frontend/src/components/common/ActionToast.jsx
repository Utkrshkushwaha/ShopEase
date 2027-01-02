import { CircleCheck, X } from "lucide-react";
import "./actionToast.css";

export default function ActionToast({ toast, dismissToast, aboveWishlist = false }) {
  return (
    <div className={"shop-action-toast" + (toast ? "" : " is-empty") + (aboveWishlist ? " above-wishlist" : "")}>
      {toast && <CircleCheck size={22} aria-hidden="true" />}
      <span role="status" aria-live="polite" aria-atomic="true">{toast?.text || ""}</span>
      {toast && (
        <button type="button" aria-label="Dismiss notification" onClick={dismissToast}>
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
