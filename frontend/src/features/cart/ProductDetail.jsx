import { useState } from "react";
import { Plus, Minus, ShoppingBag } from "lucide-react";
import StoreArt from "../../components/common/StoreArt";
import { catalogArt } from "../../components/common/catalogArt";
import { money } from "./money";

export default function ProductDetail({ p, busy, act, signedIn }) {
  const art = catalogArt(p.name, p.category?.name, p.id);
  const [quantity, setQuantity] = useState(1);
  const available = p.stockQuantity > 0;
  return (
    <section className="product-focus">
      <div className="photo" style={art.tint}>
        <StoreArt art={art} src={p.imageUrl} />
      </div>
      <div className="product-copy">
        <div className="kind">{p.category?.name || "ShopEase"}</div>
        <h2 id="product-name">{p.name}</h2>
        <div className="focus-price">{money(p.price)}</div>
        <span className={available ? "stock" : "stock sold"}>
          {available ? p.stockQuantity + " in stock" : "Sold out"}
        </span>
        <p>{p.description}</p>
        {available && signedIn && (
          <div className="line selector">
            <b>Quantity</b>
            <div className="stepper">
              <button
                aria-label="Decrease quantity"
                disabled={busy || quantity === 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                <Minus size={16} />
              </button>
              <output>{quantity}</output>
              <button
                aria-label="Increase quantity"
                disabled={busy || quantity >= p.stockQuantity}
                onClick={() => setQuantity(quantity + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        )}
        <button
          className="pill"
          disabled={busy || !available}
          onClick={() => act("add", { id: p.id, quantity })}
        >
          <ShoppingBag size={18} />
          {!available
            ? "Sold out"
            : signedIn
              ? "Add to cart"
              : "Sign in to shop"}
        </button>
      </div>
    </section>
  );
}
