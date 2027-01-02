import ActionToast from "../../components/common/ActionToast";
import ImageField from "./ImageField";
import StoreArt from "../../components/common/StoreArt";
import { catalogArt } from "../../components/common/catalogArt";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Package,
  Layers,
  Receipt,
  RefreshCw,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import { money } from "../cart/money";
import "./admin.css";

const next = {
  PLACED: "CONFIRMED",
  CONFIRMED: "SHIPPED",
  SHIPPED: "DELIVERED",
};
const tabs = ["Orders", "Products", "Categories"];
const icons = [Receipt, Package, Layers];
const date = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const describe = (err) =>
  ({
    400: "Check the submitted fields and try again.",
    403: "Access denied. Sign in again with an administrator account.",
    404: "This record is no longer available. Refresh the list.",
    409: "The record conflicts with existing data. Refresh before trying again.",
  })[err.status] || "Couldn’t verify the result. Refresh before retrying.";

export default function AdminDashboard({ api, close, onProfile, onSignOut, adminRoute, toast, dismissToast, viewCartFromToast }) {
  const dialog = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const tab = tabs.find((name) => name.toLowerCase() === adminRoute.tab) || "Orders";
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.adminNotice || "");
  const [preview, setPreview] = useState(null);
  const [photo, setPhoto] = useState("");
  const [warning, setWarning] = useState("");
  const [processing, setProcessing] = useState(false);
  function changePhoto(value) {
    setWarning("");
    setPhoto(value);
  }
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  const access = useRef(api);
  const editorMode = adminRoute.editor;
  const editorId = adminRoute.id;
  function tabPath() { return "/admin/" + tab.toLowerCase(); }
  function goAdmin(path, notice = "") {
    navigate(path, { replace: true, state: { ...location.state, adminNotice: notice } });
  }
  useEffect(() => {
    access.current = api;
  }, [api]);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    let live = true;
    const { request, expire } = access.current;
    async function load() {
      try {
        const [orders, products, categories] = await Promise.all([
          request("/admin/orders?page=" + page + "&size=10"),
          request("/products"),
          request("/categories"),
        ]);
        const rows = Array.isArray(orders) ? orders : orders.content;
        if (![rows, products, categories].every(Array.isArray))
          throw new Error();
        const meta = orders.page || orders;
        let selected = null;
        if (editorMode === "add") selected = {};
        if (editorMode === "edit") {
          selected = tab === "Orders"
            ? await request("/admin/orders/" + editorId)
            : (tab === "Products" ? products : categories).find((row) => Number(row.id) === editorId);
          if (!selected || (tab === "Orders" && (!Array.isArray(selected.items) || !selected.order?.orderId))) {
            throw Object.assign(new Error("Record unavailable"), { status: 404 });
          }
        }
        if (live) {
          setResult({
            orders: rows,
            products,
            categories,
            pages: meta.totalPages ?? 1,
            total: meta.totalElements ?? rows.length,
          });
          if (selected) {
            setEditor(selected);
            setPreview(catalogArt(selected.name, selected.category?.name, tab === "Products" ? selected.id : null));
            setPhoto(selected.imageUrl || "");
          }
        }
      } catch (err) {
        if (!live) return;
        if (err.status === 401) return expire();
        setError(describe(err));
      }
    }
    load();
    return () => {
      live = false;
    };
  }, [page, version, tab, editorMode, editorId]);
  function edit(data) {
    if (!data) return goAdmin(tabPath());
    goAdmin(tabPath() + (data.id ? "/edit/" + data.id : "/add"));
  }
  function refresh(p = page) {
    setEditor(null);
    setConfirm(false);
    setError("");
    setResult(null);
    setPage(p);
    setVersion((v) => v + 1);
  }
  async function run(task) {
    if (lock.current || processing) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (e) {
      if (e.status === 401) {
        api.expire();
        return;
      }
      setError(describe(e));
      setConfirm(false);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function view(row) {
    if (tab === "Orders") goAdmin(tabPath() + "/" + row.orderId);
    else edit(row);
  }
  function save(path, body, method, message) {
    run(async () => {
      await api.request(path, body, method);
      api.refreshProducts();
      goAdmin(tabPath(), message);
    });
  }
  function submit(e) {
    e.preventDefault();
    if (processing || busy) return;
    if (tab === "Categories" && editor.id)
      return save(
        "/categories/" + editor.id + "/image",
        { imageUrl: photo },
        "PUT",
        "Category image updated.",
      );
    const f = new FormData(e.currentTarget);
    const body = {
      imageUrl: photo,
      name: f.get("name").trim(),
      description: f.get("description").trim(),
    };
    if (!body.name) {
      setError("Enter a name.");
      return;
    }
    if (tab === "Categories")
      return save("/categories", body, "POST", "Category created.");
    Object.assign(body, {
      price: Number(f.get("price")),
      stockQuantity: Number(f.get("stock")),
      category: { id: Number(f.get("category")) },
    });
    save(
      "/products" + (editor.id ? "/" + editor.id : ""),
      body,
      editor.id ? "PUT" : "POST",
      editor.id ? "Product updated." : "Product created.",
    );
  }
  const o = editor?.order;
  const target = next[o?.status];
  const counts = result
    ? [result.total, result.products.length, result.categories.length]
    : [];
  const rows = result
    ? result[tab.toLowerCase()].filter(
        (r) =>
          !filter.trim() ||
          (r.name || "").toLowerCase().includes(filter.trim().toLowerCase()),
      )
    : [];
  const type = tab === "Categories" ? "category" : "product";
  const loading = !result && !error;
  return (
    <dialog
      ref={dialog}
      className="admin"
      aria-label="Admin dashboard"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="admin-top">
        <b>
          <ShoppingBag /> ShopEase <small>ADMIN</small>
        </b>
        <button onClick={close} disabled={busy}>
          <ArrowLeft size={17} /> Store
        </button>
      </div>
      <div className="admin-main">
        <div className="line">
          <h2>Store overview</h2>
          {!editorMode && !editor && (
            <button
              disabled={busy || loading}
              onClick={() => {
                setNotice("");
                refresh();
              }}
            >
              <RefreshCw size={16} /> Refresh
            </button>
          )}
        </div>
        {!editor && <div className="profile-admin-links">
          <button disabled={busy} onClick={onProfile}>My profile</button>
          <button disabled={busy} onClick={onSignOut}>Sign out</button>
        </div>}
        <div className="metrics">
          {tabs.map((t, k) => {
            const Icon = icons[k];
            return (
              <button
                key={t}
                disabled={busy}
                aria-pressed={t === tab}
                onClick={() => {
                  if (t === tab) return;
                  goAdmin("/admin/" + t.toLowerCase());
                }}
              >
                <Icon />
                <span>{t}</span>
                <b>{counts[k] ?? "–"}</b>
              </button>
            );
          })}
        </div>
        {notice && (
          <p className="placed" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className="issue" role="alert">
            {error}
          </p>
        )}
        {loading && <p role="status">Loading store data…</p>}
        {error && editorMode && !editor && (
          <button className="switch" onClick={() => goAdmin(tabPath())}>Back to list</button>
        )}
        {result && !editor && (
          <>
            <div className="line listing">
              <h3>{tab}</h3>
              {tab !== "Orders" && (
                <button className="create" onClick={() => edit({})}>
                  <Plus size={16} />
                  New {type}
                </button>
              )}
            </div>
            {tab !== "Orders" && (
              <input
                type="search"
                aria-label={"Filter " + tab}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter by name"
              />
            )}
            {!rows.length && <p>No records found.</p>}
            {rows.map((r) =>
              tab === "Orders" ? (
                <button
                  className="admin-row"
                  key={r.orderId}
                  disabled={busy}
                  onClick={() => view(r)}
                >
                  <b>Order #{r.orderId}</b>
                  <span>{date(r.orderDate)}</span>
                  <span className="order-tag" data-status={r.status}>
                    {r.status}
                  </span>
                  <b>{money(r.totalAmount)}</b>
                  <ChevronRight size={17} />
                </button>
              ) : tab === "Products" ? (
                <button
                  className="admin-row"
                  key={r.id}
                  onClick={() => view(r)}
                >
                  <b>{r.name}</b>
                  <span>{r.category?.name}</span>
                  <span>{r.stockQuantity} in stock</span>
                  <b>{money(r.price)}</b>
                  <ChevronRight size={17} />
                </button>
              ) : (
                <button
                  className="admin-cat"
                  key={r.id}
                  onClick={() => view(r)}
                >
                  <b>{r.name}</b>
                  <span>Change image →</span>
                </button>
              ),
            )}
            {tab === "Orders" && result.pages > 1 && (
              <div className="line pages">
                <button
                  disabled={busy || !page}
                  onClick={() => refresh(page - 1)}
                >
                  Previous
                </button>{" "}
                {page + 1} / {result.pages}{" "}
                <button
                  disabled={busy || page + 1 >= result.pages}
                  onClick={() => refresh(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
        {result && editor && (
          <>
            <div className="line listing">
              <h3>
                {o
                  ? "Order #" + o.orderId
                  : (editor.id ? "Edit " : "New ") + type}
              </h3>
              <button
                aria-label="Close details"
                disabled={busy}
                onClick={() => edit(null)}
              >
                <X />
              </button>
            </div>
            {o ? (
              <div className="admin-detail">
                <div className="line">
                  <span>{date(o.orderDate)}</span>
                  <span className="order-tag" data-status={o.status}>
                    {o.status}
                  </span>
                </div>
                {editor.items.map((item, k) => (
                  <div className="line purchase" key={k}>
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
                  Total <b>{money(o.totalAmount)}</b>
                </p>
                <p className="destination">
                  <b>Shipping address</b>
                  {o.shippingAddress}
                </p>
                {target &&
                  (!confirm ? (
                    <button className="pill" onClick={() => setConfirm(true)}>
                      Mark as {target}
                    </button>
                  ) : (
                    <>
                      <p>
                        Move order #{o.orderId} from {o.status} to {target}?
                        This step cannot be reversed here.
                      </p>
                      <button
                        className="pill"
                        disabled={busy}
                        onClick={() =>
                          save(
                            "/admin/orders/" + o.orderId + "/status",
                            { status: target },
                            "PUT",
                            "Order #" +
                              o.orderId +
                              " updated to " +
                              target +
                              ".",
                          )
                        }
                      >
                        Confirm change
                      </button>
                      <button
                        className="switch"
                        disabled={busy}
                        onClick={() => setConfirm(false)}
                      >
                        Keep current status
                      </button>
                    </>
                  ))}
              </div>
            ) : (
              <form
                onSubmit={submit}
                onChange={(e) => {
                  const fields = e.currentTarget.elements;
                  const category = result.categories?.find(
                    (c) => String(c.id) === fields.namedItem("category")?.value,
                  );
                  setPreview(
                    catalogArt(
                      fields.namedItem("name")?.value || editor.name,
                      category?.name,
                      tab === "Products" ? editor.id : null,
                    ),
                  );
                }}
              >
                {preview && (
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 16 }}
                  >
                    <div
                      style={{
                        ...preview.tint,
                        background: "var(--tint)",
                        borderRadius: 14,
                        padding: 4,
                      }}
                    >
                      <StoreArt
                        key={photo}
                        art={preview}
                        src={photo}
                        width={90}
                        onFail={() =>
                          setWarning(
                            "Image unavailable. Showing automatic artwork.",
                          )
                        }
                      />
                    </div>
                    <div>
                      <strong>Store preview</strong>
                      <br />
                      <small>
                        {photo && !warning ? "Custom photo" : preview.label}
                      </small>
                    </div>
                  </div>
                )}
                <ImageField
                  value={photo}
                  change={changePhoto}
                  warn={setWarning}
                  busy={busy || processing}
                  processing={setProcessing}
                />
                {warning && <p role="alert">{warning}</p>}
                {tab === "Categories" && editor.id ? (
                  <p>{editor.name}</p>
                ) : (
                  <>
                    <label>
                      Name
                      <input
                        required
                        maxLength={255}
                        name="name"
                        defaultValue={editor.name}
                      />
                    </label>
                    <label>
                      Description
                      <textarea
                        required
                        maxLength={255}
                        name="description"
                        defaultValue={editor.description}
                      />
                    </label>
                    {tab === "Products" && (
                      <>
                        <label>
                          Category
                          <select
                            aria-label="Category"
                            name="category"
                            required
                            defaultValue={editor.category?.id ?? ""}
                          >
                            <option value="" disabled>
                              Select category
                            </option>
                            {result.categories.map((c) => (
                              <option value={c.id} key={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="line">
                          <label>
                            Price (INR)
                            <input
                              type="number"
                              name="price"
                              required
                              min="0.01"
                              step="0.01"
                              defaultValue={editor.price}
                            />
                          </label>
                          <label>
                            Stock
                            <input
                              type="number"
                              min="0"
                              max="2147483647"
                              name="stock"
                              required
                              defaultValue={editor.stockQuantity}
                            />
                          </label>
                        </div>
                      </>
                    )}
                  </>
                )}
                <button
                  className="pill"
                  disabled={busy || confirm || processing}
                >
                  Save {type}
                </button>
                {tab === "Products" &&
                  editor.id &&
                  (!confirm ? (
                    <button
                      type="button"
                      className="switch"
                      onClick={() => setConfirm(true)}
                    >
                      Delete product
                    </button>
                  ) : (
                    <div>
                      <p>Delete {editor.name} permanently?</p>
                      <button
                        className="switch"
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirm(false)}
                      >
                        Keep product
                      </button>
                      <button
                        className="switch"
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          save(
                            "/products/" + editor.id,
                            undefined,
                            "DELETE",
                            "Product deleted.",
                          )
                        }
                      >
                        Confirm deletion
                      </button>
                    </div>
                  ))}
              </form>
            )}
          </>
        )}
        {busy && <p role="status">Please wait…</p>}
      </div>
      <ActionToast {...{toast, dismissToast, viewCartFromToast}} />
    </dialog>
  );
}
