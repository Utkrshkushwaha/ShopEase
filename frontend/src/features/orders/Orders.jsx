import { ChevronRight, Package, Check, MapPin } from "lucide-react";
import { money } from "../cart/money";
import "./Orders.css";

const stages = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED"];
function date(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}
function Badge({ status }) {
  return (
    <span className="order-tag" data-status={status}>
      {status}
    </span>
  );
}
export default function Orders({ history, detail, panel, busy, act, open }) {
  if (panel === "history")
    return (
      <div className="orders">
        {!history.length && (
          <p>No orders yet. Your first purchase will appear here.</p>
        )}
        {history.map((row) => (
          <button
            key={row.orderId}
            className="order-link"
            disabled={busy}
            onClick={() => act("details", row.orderId)}
          >
            <Package size={22} />
            <span>
              <b>Order #{row.orderId}</b>
              <small>{date(row.orderDate)}</small>
            </span>
            <span>
              <Badge status={row.status} />
              <b>{money(row.totalAmount)}</b>
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
        <button
          className="switch"
          disabled={busy}
          onClick={() => open("account")}
        >
          Back to account
        </button>
      </div>
    );
  const { order, items } = detail;
  if (panel === "confirmCancel")
    return (
      <>
        <p>
          This cancels all items in order #{order.orderId} (
          {money(order.totalAmount)}) and returns them to stock. This action
          cannot be undone.
        </p>
        <button
          className="pill"
          disabled={busy}
          onClick={() => open("details")}
        >
          Keep order
        </button>
        <button
          className="switch"
          disabled={busy}
          onClick={() => act("cancel")}
        >
          Yes, cancel order #{order.orderId}
        </button>
      </>
    );
  return (
    <div className="orders">
      <div className="line">
        <b>
          #{order.orderId} · {date(order.orderDate)}
        </b>
        <Badge status={order.status} />
      </div>
      {stages.includes(order.status) && (
        <ol className="order-progress">
          {stages.map((stage, index) => {
            const reached = index <= stages.indexOf(order.status);
            return (
              <li
                key={stage}
                data-reached={reached}
                aria-current={stage === order.status ? "step" : undefined}
              >
                <span>{reached ? <Check size={14} /> : index + 1}</span>
                {stage.toLowerCase()}
              </li>
            );
          })}
        </ol>
      )}
      {items.map((item, index) => (
        <div className="order-entry line" key={item.productId + "-" + index}>
          <span>
            {item.productName}
            <small>
              {money(item.priceAtPurchase)} × {item.quantity}
            </small>
          </span>
          <b>{money(item.subtotal)}</b>
        </div>
      ))}
      <p className="line sum">
        Order total <b>{money(order.totalAmount)}</b>
      </p>
      <div className="shipping">
        <MapPin size={18} />
        <span>
          <b>Shipping address</b>
          {order.shippingAddress}
        </span>
      </div>
      <button className="pill" disabled={busy} onClick={() => act("history")}>
        All orders
      </button>
      {["PLACED", "CONFIRMED"].includes(order.status) && (
        <button
          className="switch"
          disabled={busy}
          onClick={() => open("confirmCancel")}
        >
          Cancel order
        </button>
      )}
    </div>
  );
}
