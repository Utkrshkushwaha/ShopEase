import ItemArt from "./ItemArt";
import { ShoppingBag, Plus, Minus, ArrowRight, Trash2 } from "lucide-react";
import { money } from "./money";
export default function CartView({ products, cart, busy, act, open, close }) {
  if (!cart)
    return busy ? null : (
      <button className="switch" onClick={() => act("cart")}>
        Refresh cart
      </button>
    );
  if (!cart.items.length)
    return (
      <>
        <div className="empty-cart">
          <ShoppingBag size={38} />
          <p>Your cart is empty.</p>
        </div>
        <button className="pill" onClick={close}>
          Continue shopping
        </button>
      </>
    );
  return (
    <>
      <div className="bag-count">
        {cart.items.reduce((n, i) => n + i.quantity, 0)}{" "}
        {cart.items.length === 1 && cart.items[0].quantity === 1
          ? "item"
          : "items"}
      </div>
      {cart.items.map(
        ({ productId, productName, quantity, price, subtotal }) => {
          const adjust = (delta) =>
            act("update", { productId, quantity: quantity + delta });
          return (
            <section className="basket-row" key={productId}>
              <ItemArt products={products} item={{ productId, productName }} />
              <div className="row-info">
                <div className="line">
                  <b>{productName}</b>
                  <b>{money(subtotal)}</b>
                </div>
                <small>{money(price)} each</small>
                <div className="line">
                  <div className="stepper">
                    <button
                      aria-label={"Decrease " + productName}
                      disabled={busy || quantity <= 1}
                      onClick={() => adjust(-1)}
                    >
                      <Minus size={16} />
                    </button>
                    <output>{quantity}</output>
                    <button
                      aria-label={"Increase " + productName}
                      disabled={busy}
                      onClick={() => adjust(1)}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    className="remove"
                    disabled={busy}
                    onClick={() => act("remove", productId)}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            </section>
          );
        },
      )}
      <p className="line sum" aria-live="polite">
        Total <b>{money(cart.totalAmount)}</b>
      </p>
      <button className="pill" disabled={busy} onClick={() => open("checkout")}>
        Checkout <ArrowRight size={18} />
      </button>
      <button className="switch" disabled={busy} onClick={close}>
        Continue shopping
      </button>
    </>
  );
}
