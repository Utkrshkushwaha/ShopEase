import ActionToast from "./components/common/ActionToast";
import ShoppingAssistant from "./features/ai/ShoppingAssistant";
import { useEffect, useMemo, useState } from "react";
import {
  useLocation,
  useNavigate,
} from "react-router-dom";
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
  getProductById,
} from "./features/products/productService";
import ShoppingPanel from "./features/cart/ShoppingPanel";
import useShopping from "./features/cart/useShopping";
import { catalogUrl, parseRoute } from "./routes/shopRoutes";
import "./styles/signature.css";
import "./styles/checkout.css";

const EMPTY_ITEMS = [];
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
  return { items: EMPTY_ITEMS, loading: true };

return {
  items: EMPTY_ITEMS,
  ...result,
  retry: () => retry(attempt + 1),
};
}

const loadCategories = (_, signal) => getAllCategories(signal);
function loadProducts(query, signal) {
  if (query.category) return getProductsByCategory(query.category.id, signal);
  if (query.keyword) return searchProducts(query.keyword, signal);
  return getAllProducts(signal);
}

function useProduct(productId, version) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!productId) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const product = await getProductById(productId, signal);

        if (!product || Number(product.id) !== productId) {
          throw new Error("Invalid product response");
        }

        if (!signal.aborted) {
          setResult({ productId, attempt, version, product });
        }
      } catch {
        if (!signal.aborted) {
          setResult({
            productId,
            attempt,
            version,
            error: true,
          });
        }
      }
    }

    load();

    return () => controller.abort();
  }, [productId, attempt, version]);

  if (!productId) return {};

  if (
    result?.productId !== productId ||
    result?.attempt !== attempt ||
    result?.version !== version
  ) {
    return { loading: true };
  }

  return {
    ...result,
    retry: () => setAttempt((v) => v + 1),
  };
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [categoryVersion, bump] = useState(0);
  const shopping = useShopping(() => bump((v) => v + 1));
  const { route, cart, busy, act, open, signedIn, restoring } = shopping;
  const productId = route.kind === "product" ? route.id : null;
  const selectedProduct = useProduct(productId, categoryVersion);
  const activePanel = productId ? selectedProduct.product
    : route.kind === "panel" && (!route.protected || signedIn)
      ? route.panel : null;

  const { saved, toggle, notice, dismiss, undo, temporary, status, retry } =
    useWishlist(shopping.token, shopping.expire);
  const categories = useList(loadCategories, categoryVersion);
  const background = catalogUrl(location);
  const [path, search = ""] = background.split("?");
  const params = new URLSearchParams(search);
  const sortValue = params.get("sort");
  const sort = ["asc", "desc"].includes(sortValue) ? sortValue : "featured";
  const keyword = params.get("q") || "";
  const categoryId = parseRoute(path).categoryId;
  const query = useMemo(() => ({
    category: categoryId ? { id: categoryId } : null,
    keyword: path === "/search" ? keyword : "",
    saved: path === "/wishlist",
    all: path === "/products",
    // Changes after admin edits or order mutations refresh the catalog.
    version: categoryVersion,
  }), [categoryId, path, keyword, categoryVersion]);
  const activeCategory = categoryId
    ? categories.items.find((c) => Number(c.id) === categoryId) || { id: categoryId, name: "Category" }
    : null;
  const missingCategory = Boolean(categoryId && !categories.loading && !categories.error &&
    !categories.items.some((c) => Number(c.id) === categoryId));
  const notFound = route.kind === "notFound" || (route.kind === "catalog" && missingCategory);
  const products = useList(loadProducts, query);
  const featured = path === "/";
  const footwear = categories.items.find((c) => c.name.toLowerCase() === "footwear");
  const visible = products.items.filter((p) => !query.saved || saved.includes(p.id));
  if (sort !== "featured")
    visible.sort((a, b) => (a.price - b.price) * (sort === "asc" ? 1 : -1));
  const heading = query.saved ? "Wishlist" : query.all ? "All products"
    : activeCategory?.name || (path === "/search" ? "Results for “" + query.keyword + "”" : "Featured products");

  function setSort(value) {
    const next = new URLSearchParams(search);
    if (value === "featured") next.delete("sort");
    else next.set("sort", value);
    const suffix = next.toString();
    navigate(path + (suffix ? "?" + suffix : ""));
  }

  function browse(next = {}) {
    dismiss();
    const destination = next.category ? `/category/${next.category.id}`
      : next.keyword ? `/search?q=${encodeURIComponent(next.keyword)}`
      : next.saved ? "/wishlist" : next.all ? "/products" : "/";
    navigate(destination);
    requestAnimationFrame(() => {
      if (Object.keys(next).length) document.getElementById("products")?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }

  function viewProduct(product) {
    dismiss();
    open(product);
  }

  function closePanel() {
    if (busy) return;
    if (route.panel === "changePassword" && location.state?.from !== "/profile") {
      navigate("/profile", { replace: true, state: { background, from: background } });
      return;
    }
    shopping.close();
  }
  return (
    <div className="se">
      <Navbar
        firstName={shopping.profile?.name?.trim().split(/\s+/)[0]}
        key={background}
        initialInput={query.keyword}
        {...{ browse, open, act }}
        busy={busy || restoring}
        signedIn={signedIn}
        saved={saved.length}
        count={cart?.items?.reduce((sum, i) => sum + i.quantity, 0) || 0}
      />
      <main className="wrap">
        {restoring && <p role="status">Restoring your session…</p>}
        {notFound ? (
          <section className="catalog">
            <h2>Page not found</h2>
            <p>We couldn't find that page or category.</p>
            <button onClick={() => browse()}>Back to ShopEase</button>
          </section>
        ) : <>
        {productId && selectedProduct.loading && (
  <p role="status">Loading product details...</p>
)}

{productId && selectedProduct.error && (
  <div role="alert">
    <p>Product unavailable or could not be loaded.</p>

    <button onClick={selectedProduct.retry}>
      Retry
    </button>

    <button onClick={closePanel}>
      Back to shop
    </button>
  </div>
)}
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
              active={activeCategory}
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
                 onView={() => viewProduct(p)}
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
        </>}
      </main>
      <Footer
        categories={categories.items}
        browse={browse}
        shopping={shopping}
        saved={saved.length}
      />
      {notice && !activePanel && (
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
      {!activePanel && <ActionToast toast={shopping.toast} dismissToast={shopping.dismissToast} viewCartFromToast={shopping.viewCartFromToast} aboveWishlist={Boolean(notice)} />}
      <ShoppingAssistant
        key={shopping.signedIn ? "member" : "guest"}
        shopping={shopping}
        products={products.items}
        hidden={Boolean(activePanel || notice || shopping.toast || restoring || route.protected)}
      />
      {activePanel && (
        <ShoppingPanel
          key={location.key}
          showWishlist={() => browse({ saved: true })}
          products={products.items}
          {...shopping}
          panel={activePanel}
          close={closePanel}
        />
      )}
    </div>
  );
}
