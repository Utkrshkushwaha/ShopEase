import { useState } from "react";
import { ShoppingBag, Search, Heart, User, ShoppingCart } from "lucide-react";

export default function Navbar({
  firstName,
  initialInput,
  browse,
  open,
  act,
  busy,
  signedIn,
  saved,
  count,
}) {
  const [input, setInput] = useState(initialInput || "");
  return (
    <header>
      <div className="wrap bar">
        <button
          className="brand"
          onClick={() => { setInput(""); browse(); }}
          aria-label="ShopEase home"
        >
          <ShoppingBag size={29} />
          <span>
            Shop<em>Ease</em>
          </span>
        </button>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            browse({ keyword: input.trim() });
          }}
        >
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search ShopEase"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button aria-label="Search">
            <Search size={20} />
          </button>
        </form>
        <nav>
          <button
            aria-label={"Saved items, " + saved}
            onClick={() => browse({ saved: true })}
          >
            <Heart />
            {saved > 0 && <small>{saved}</small>}
          </button>
          <button
            disabled={busy}
            aria-label={signedIn ? "Account" : "Login"}
            onClick={() => open(signedIn ? "account" : "login")}
          >
            <User />
            <span className="profile-name">{signedIn ? firstName || "Account" : "Login"}</span>
          </button>
          <button
            disabled={busy}
            aria-label={"Cart, " + count}
            onClick={() => act("cart")}
          >
            <ShoppingCart />
            <span>Cart</span>
            {count > 0 && <small>{count}</small>}
          </button>
        </nav>
      </div>
    </header>
  );
}
