import ShoppingAssistant from "./features/ai/ShoppingAssistant";
import { useEffect, useState } from "react";
import { X, Heart } from "lucide-react";
import Footer from "./components/layout/Footer";
import useWishlist from "./features/wishlist/useWishlist";
import Navbar from "./components/layout/Navbar";
import HeroBanner from "./components/layout/HeroBanner";
import CategorySection from "./features/categories/CategorySection";
import ProductCard from "./features/products/ProductCard";
import { getAllCategories } from "./features/categories/categoryService";
import {
  getAllProducts,
  getProductsByCategory,
  searchProducts,
} from "./features/products/productService";
import ShoppingPanel from "./features/cart/ShoppingPanel";
import useShopping from "./features/cart/useShopping";
import "./styles/signature.css";
import "./styles/checkout.css";

function useList(load, query) {
  const [result, setResult] = useState({});
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      try {
        const items = await load(query, signal);
        if (!Array.isArray(items)) throw new Error("Unexpected response");
        if (!signal.aborted) setResult({ query, attempt, items });
      } catch {
        if (!signal.aborted) setResult({ query, attempt, error: true });
      }
    }
    run();
    return () => controller.abort();
  }, [load, query, attempt]);
  if (result.query !== query || result.attempt !== attempt)
    return { items: [], loading: true };
  return { items: [], ...result, retry: () => retry(attempt + 1) };
}

const loadCategories = (_, signal) => getAllCategories(signal);
function loadProducts(query, signal) {
  if (query.category) return getProductsByCategory(query.category.id, signal);
  if (query.keyword) return searchProducts(query.keyword, signal);
  return getAllProducts(signal);
}

export default function App() {
  const [query, setQuery] = useState({});
  const [input, setInput] = useState("");

  const [sort, setSort] = useState("featured");
  const [categoryVersion, bump] = useState(0);
  const shopping = useShopping(() => {
    setQuery((previous) => ({ ...previous }));
    bump((v) => v + 1);
  });
  const { panel, cart, busy, act, open, signedIn } = shopping;
  
  const {saved,toggle,notice,dismiss,undo,temporary,status,retry}
    = useWishlist(shopping.token);

  const categories = useList(loadCategories, categoryVersion);
  const products = useList(loadProducts, query);
  const featured =
    !query.keyword && !query.category && !query.saved && !query.all;
  const footwear = categories.items.find(
    (c) => c.name.toLowerCase() === "footwear",
  );
  const visible = products.items.filter(
    (p) => !query.saved || saved.includes(p.id),
  );
  if (sort !== "featured")
    visible.sort((a, b) => (a.price - b.price) * (sort === "asc" ? 1 : -1));
  const heading = query.saved
    ? "Wishlist"
    : query.all
      ? "All products"
      : query.category?.name ||
        (query.keyword
          ? "Results for “" + query.keyword + "”"
          : "Featured products");

  function browse(next = {}) {
    dismiss();
    setQuery(next);
    setInput(next.keyword || "");
    requestAnimationFrame(() => {
      if (Object.keys(next).length)
        document.getElementById("products")?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }
  return (
    <div className="se">
      <Navbar
        firstName={shopping.profile?.name?.trim().split(/\s+/)[0]}
        {...{ input, setInput, browse, open, act, busy }}
        signedIn={signedIn}
        saved={saved.length}
        count={cart?.items?.reduce((sum, i) => sum + i.quantity, 0) || 0}
      />
      <main className="wrap">
        {featured && <HeroBanner footwear={footwear} browse={browse} />}
        {!query.saved &&
          (categories.error ? (
            <p>
              Categories unavailable.{" "}
              <button onClick={categories.retry}>Retry</button>
            </p>
          ) : (
            <CategorySection
              loading={categories.loading}
              categories={categories.items}
              active={query.category}
              browse={browse}
            />
          ))}
        <section id="products" className="catalog">
          <div className="line">
            <h2>{heading}</h2>
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="asc">Price: low to high</option>
              <option value="desc">Price: high to low</option>
            </select>
          </div>
          {query.saved && (
            <span className="wish-note">
              {signedIn ? 'Saved to your account.' : temporary
                ? "Saved for this tab only."
                : "Saved in this browser."}{" "}
              {!products.loading &&
                !products.error &&
                visible.length + " available"}
            </span>
          )}
          
{query.saved && status ?
  <p role="status">
    {status}
    <button onClick={retry}>Retry</button>
  </p> : products.loading ? (
            <div className="cards" role="status" aria-label="Loading products">
              <div className="loading" />
              <div className="loading" />
            </div>
          ) : products.error ? (
            <p role="alert">
              Couldn’t load products. Check that Spring Boot is running.{" "}
              <button onClick={products.retry}>Retry</button>
            </p>
          ) : query.saved && !visible.length ? (
            <div className="wish-empty">
              <Heart size={32} />
              <h3>
                {saved.length
                  ? "Saved products are unavailable"
                  : "Your wishlist is empty"}
              </h3>
              <p>Tap the heart on a product to save it here.</p>
              <button onClick={() => browse({ all: true })}>
                Browse products
              </button>
            </div>
          ) : !visible.length ? (
            <p role="status">
              {query.saved
                ? "Tap the heart on a product to save it here."
                : "No products found."}{" "}
              <button onClick={() => browse()}>Show all products</button>
            </p>
          ) : (
            <div className="cards">
              {visible.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  saved={saved.includes(p.id)}
                  onSave={() => toggle(p)}
                  onView={() => open(p)}
                />
              ))}
            </div>
          )}
          {!featured && !query.all && visible.length > 0 && (
            <button className="reset" onClick={() => browse()}>
              <X size={16} /> {query.saved ? "Back to shop" : "Clear filters"}
            </button>
          )}
        </section>
      </main>
      <Footer
        categories={categories.items}
        browse={browse}
        shopping={shopping}
        saved={saved.length}
      />
      {notice && !panel && (
        <div className="save-toast">
          <span role="status">
            {notice.error ? "Wishlist" : notice.removed ? "Removed" : "Saved"} · {notice.name}
          </span>
          {notice.error ? <button onClick={retry}>Retry</button> : notice.removed ? (
            <button onClick={undo}>Undo</button>
          ) : (
            <button onClick={() => browse({ saved: true })}>
              View wishlist
            </button>
          )}
          <button aria-label="Dismiss message" onClick={dismiss}>
            <X size={18} />
          </button>
        </div>
      )}
      <ShoppingAssistant
        key={shopping.signedIn ? "member" : "guest"}
        shopping={shopping}
        products={products.items}
        hidden={Boolean(panel || notice)}
      />
      {panel && (
        <ShoppingPanel
          showWishlist={() => { open(null); browse({ saved: true }); }}
          products={products.items}
          {...shopping}
          close={() => open(null)}
        />
      )}
    </div>
  );
}
