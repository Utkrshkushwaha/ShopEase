import { CheckCircle2, MapPin, ArrowLeft } from "lucide-react";
import { money } from "../cart/money";
import ItemArt from "../cart/ItemArt";

export default function Checkout({
  order,
  cart,
  act,
  open,
  busy,
  close,
  products,
  address,
  setAddress,
}) {
  if (order)
    return (
      <>
        <section className="receipt-top">
          <CheckCircle2 size={40} />
          <h3>Order #{order.orderId}</h3>
          <b>{order.status}</b>
        </section>
        <p className="kind">Shipping address</p>
        <div>{order.shippingAddress}</div>
        <p className="line sum">
          Order total <b>{money(order.totalAmount)}</b>
        </p>
        <button className="pill" onClick={close}>
          Continue shopping
        </button>
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act("place", address);
      }}
    >
      <label className="ship-label">
        <span>
          <MapPin size={18} /> Shipping address
        </span>
        <textarea
          required
          maxLength={500}
          autoComplete="street-address"
          rows={3}
          placeholder="House number, street, city, state and PIN code"
          value={address}
          disabled={busy}
          onChange={(e) => setAddress(e.target.value)}
        />
      </label>
      <div className="line summary-head">
        <b>Order summary</b>
        <button type="button" disabled={busy} onClick={() => open("cart")}>
          <ArrowLeft size={15} />
          Edit cart
        </button>
      </div>
      <div className="summary-list">
        {cart.items.map((i) => (
          <div className="review-item" key={i.productId}>
            <ItemArt item={i} products={products} />
            <div>
              <b>{i.productName}</b>
              <small>
                {money(i.price)} × {i.quantity}
              </small>
            </div>
            <b>{money(i.subtotal)}</b>
          </div>
        ))}
      </div>
      <p className="line sum">
        Total <b>{money(cart.totalAmount)}</b>
      </p>
      <button className="pill" disabled={busy || !address.trim()}>
        Place order · {money(cart.totalAmount)}
      </button>
      <p className="hint">This is a demo checkout. No payment will be taken.</p>
    </form>
  );
}
