import StoreArt from "../../components/common/StoreArt";
import { catalogArt } from "../../components/common/catalogArt";
import { ArrowRight } from "lucide-react";
export default function CategorySection({ loading, categories, active, browse }) {
  if (loading) {
    // Match the five current category slots while the first request is pending.
    return (
      <section className="collections" aria-busy="true" aria-label="Loading categories">
        <div className="line">
          <h2>Shop by category</h2>
          <button disabled style={{ visibility: "hidden" }}>View all <ArrowRight size={17} /></button>
        </div>
        <div className="tiles" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((slot) => (
            <button key={slot} type="button" disabled style={{ background: "#edf2f7" }}>
              <span className="art" style={{ visibility: "hidden" }} />
              {"\u00a0"}
            </button>
          ))}
        </div>
      </section>
    );
  }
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
