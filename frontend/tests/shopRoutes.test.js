import assert from "node:assert/strict";
import test from "node:test";
import { parseRoute, catalogUrl, internalUrl, closeDestination, entryState } from "../src/routes/shopRoutes.js";

test("catalog URLs and safe numeric IDs", () => {
  for (const url of ["/", "/products", "/search", "/wishlist"]) assert.equal(parseRoute(url).kind, "catalog");
  assert.equal(parseRoute("/category/4").categoryId, 4);
  assert.equal(parseRoute("/product/2").id, 2);
  for (const url of ["/product/abc", "/product/0", "/category/-1", "/product/9007199254740992", "/category/2/wrong"])
    assert.equal(parseRoute(url).kind, "notFound");
});
test("protected and public authentication routes", () => {
  for (const url of ["/login", "/register", "/forgot-password"]) assert.equal(parseRoute(url).auth, true);
  for (const url of ["/cart", "/profile", "/change-password", "/checkout", "/orders", "/orders/3", "/orders/3/cancel", "/orders/3/success", "/admin"])
    assert.equal(parseRoute(url).protected, true);
  assert.equal(parseRoute("/orders/3/cancel").panel, "confirmCancel");
});
test("admin editor and tab paths", () => {
  assert.equal(parseRoute("/admin/products").tab, "products");
  assert.equal(parseRoute("/admin/products/add").editor, "add");
  assert.equal(parseRoute("/admin/products/edit/5").id, 5);
  assert.equal(parseRoute("/admin/categories/edit/4").id, 4);
  assert.equal(parseRoute("/admin/orders/12").id, 12);
  assert.equal(parseRoute("/admin/users").kind, "notFound");
});
test("background catalog preserved through modal navigation", () => {
  const category = { pathname: "/category/1", search: "?sort=asc" };
  const product = { pathname: "/product/1", search: "", state: entryState(category) };
  const cart = { pathname: "/cart", search: "", state: entryState(product) };
  assert.equal(catalogUrl(cart), "/category/1?sort=asc");
  assert.deepEqual(closeDestination(cart, true), { url: "/product/1", back: true, state: product.state });
});
test("guest closing authentication cannot reopen private path", () => {
  const auth = { pathname: "/login", search: "", state: { from: "/cart", background: "/products", canGoBack: true } };
  assert.deepEqual(closeDestination(auth, false), { url: "/products", back: false, state: null });
  assert.equal(closeDestination({ pathname: "/product/1", search: "" }, false).url, "/");
});
test("external and unknown return URLs are refused", () => {
  for (const url of ["https://example.com", "//example.com", "/\\example.com", "/unknown", null])
    assert.equal(internalUrl(url), "/");
  assert.equal(internalUrl("/search?q=shoes&sort=asc"), "/search?q=shoes&sort=asc");
});
