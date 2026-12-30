import StoreArt from "../../components/common/StoreArt";
import { catalogArt } from "../../components/common/catalogArt";
import { ArrowRight } from "lucide-react";
export default function CategorySection({ categories, active, browse }) {
  if (!categories.length) return null;
  return (
    <section className="collections">
      <div className="line">
        <h2>Shop by category</h2>
        <button onClick={() => browse()}>
          View all <ArrowRight size={17} />
        </button>
      </div>
      <div className="tiles">
        {categories.map((c) => {
          const art = catalogArt(c.name);
          return (
            <button
              key={c.id}
              style={art.tint}
              aria-pressed={active?.id === c.id}
              onClick={() => browse({ category: c })}
            >
              <StoreArt art={art} src={c.imageUrl} />
              {c.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
