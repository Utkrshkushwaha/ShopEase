import { useState, useEffect } from "react";
import StoreArt from "../../components/common/StoreArt";
import { catalogArt } from "../../components/common/catalogArt";
import { apiGet } from "../../services/api";

export default function ItemArt({ item, products }) {
  const [extra, setExtra] = useState(null);
  const match = products.find((p) => p.id === item.productId);
  useEffect(() => {
    if (match) return;
    const controller = new AbortController();
    apiGet("/products/" + item.productId, controller.signal)
      .then(setExtra)
      .catch(() => {});
    return () => controller.abort();
  }, [item.productId, match]);
  const p = match || extra;
  const art = catalogArt(item.productName, p?.category?.name, item.productId);
  return (
    <div className="thumb" style={art.tint}>
      <StoreArt art={art} src={p?.imageUrl} />
    </div>
  );
}
