import "../../styles/productGrid.css";
import StoreArt from "../../components/common/StoreArt";
import { catalogArt } from "../../components/common/catalogArt";
import { Heart, ArrowUpRight } from "lucide-react";
export default function ProductCard({ product: p, saved, onSave, onView }) {
  const art = catalogArt(p.name, p.category?.name, p.id);
  return (
    <article className="item">
      <button className="view" onClick={onView}>
        <span className="photo" style={art.tint}>
          <StoreArt art={art} src={p.imageUrl} />
          <small>{p.stockQuantity > 0 ? "In stock" : "Sold out"}</small>
        </span>
        <span className="meta">{p.category?.name || "General"}</span>
        <span className="line">
          <b>{p.name}</b>
          <ArrowUpRight size={20} />
        </span>
        <strong>
          {Number(p.price).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
          })}
        </strong>
      </button>
      <button
        className="heart"
        aria-label={"Save " + p.name}
        aria-pressed={saved}
        onClick={onSave}
      >
        <Heart size={20} fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
