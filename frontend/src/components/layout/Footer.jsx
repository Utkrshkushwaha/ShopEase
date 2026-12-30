import {
  ArrowUp,
  ShoppingBag,
  Heart,
  ShoppingCart,
  Package,
} from "lucide-react";
import "./footer.css";

const year = new Date().getFullYear();

export default function Footer({ categories, browse, shopping, saved }) {
  const { signedIn, act, open, busy } = shopping;
  return (
    <footer className="store-end">
      <div className="wrap">
        <div className="end-grid">
          <div className="end-intro">
            <button
              className="brand"
              aria-label="Return home"
              onClick={() => browse()}
            >
              <ShoppingBag size={28} />
              <span>
                Shop<em>Ease</em>
              </span>
            </button>
            <p>Everyday essentials, all in one place.</p>
            <button className="end-link" onClick={() => browse({ all: true })}>
              Explore all products →
            </button>
          </div>
          <div className="end-group">
            <h3>Shop by category</h3>
            {categories.map((c) => (
              <button key={c.id} onClick={() => browse({ category: c })}>
                {c.name}
              </button>
            ))}
            {!categories.length && (
              <button onClick={() => browse({ all: true })}>
                All products
              </button>
            )}
          </div>
          <div className="end-group">
            <h3>Your ShopEase</h3>
            <button onClick={() => browse({ saved: true })}>
              <Heart size={16} />
              Wishlist ({saved})
            </button>
            <button disabled={busy} onClick={() => act("cart")}>
              <ShoppingCart size={16} />
              Your cart
            </button>
            {signedIn && (
              <button disabled={busy} onClick={() => act("history")}>
                <Package size={16} />
                Order history
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => open(signedIn ? "account" : "login")}
            >
              {signedIn ? "Manage account" : "Sign in to ShopEase"}
            </button>
            {!signedIn && (
              <button disabled={busy} onClick={() => open("register")}>
                Register
              </button>
            )}
          </div>
        </div>
        <div className="end-base">
          <small>© {year} ShopEase</small>
          <button
            onClick={() => {
              window.scrollTo(0, 0);
              document
                .querySelector(".se header .brand")
                ?.focus({ preventScroll: true });
            }}
          >
            Back to top <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}
