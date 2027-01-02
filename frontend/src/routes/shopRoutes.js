// One route model for catalog pages and shopping dialogs.
export const panelPaths = Object.freeze({
  login: "/login",
  register: "/register",
  recovery: "/forgot-password",
  account: "/profile",
  changePassword: "/change-password",
  cart: "/cart",
  checkout: "/checkout",
  history: "/orders",
  admin: "/admin",
});

const positiveId = (id) => {
  const value = Number(id);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
};

export function parseRoute(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (["/", "/products", "/search", "/wishlist"].includes(path))
    return { kind: "catalog" };
  const category = path.match(/^\/category\/([1-9]\d*)$/);
  if (category && positiveId(category[1]))
    return { kind: "catalog", categoryId: positiveId(category[1]) };
  const product = path.match(/^\/product\/([1-9]\d*)$/);
  if (product && positiveId(product[1]))
    return { kind: "product", id: positiveId(product[1]) };
  const order = path.match(/^\/orders\/([1-9]\d*)(?:\/(cancel|success))?$/);
  if (order && positiveId(order[1]))
    return {
      kind: "panel", protected: true, id: positiveId(order[1]),
      panel: order[2] === "cancel" ? "confirmCancel" : order[2] === "success" ? "success" : "details",
    };
  const adminEdit = path.match(/^\/admin\/(products|categories)\/(add|edit\/([1-9]\d*))$/);
  if (adminEdit && (adminEdit[2] === "add" || positiveId(adminEdit[3])))
    return { kind: "panel", protected: true, panel: "admin", tab: adminEdit[1],
      editor: adminEdit[2] === "add" ? "add" : "edit", id: positiveId(adminEdit[3]) };
  const adminOrder = path.match(/^\/admin\/orders\/([1-9]\d*)$/);
  if (adminOrder && positiveId(adminOrder[1]))
    return { kind: "panel", protected: true, panel: "admin", tab: "orders",
      editor: "edit", id: positiveId(adminOrder[1]) };
  const admin = path.match(/^\/admin(?:\/(orders|products|categories))?$/);
  if (admin)
    return { kind: "panel", protected: true, panel: "admin", tab: admin[1] || "orders" };
  const entry = Object.entries(panelPaths).find(([, url]) => url === path);
  if (entry) {
    const auth = ["login", "register", "recovery"].includes(entry[0]);
    return { kind: "panel", panel: entry[0], protected: !auth, auth };
  }
  return { kind: "notFound" };
}

export function internalUrl(value) {
  if (typeof value !== "string" || !value.startsWith("/") ||
      value.startsWith("//") || value.includes("\\")) return "/";
  const url = new URL(value, "https://shopease.invalid");
  return parseRoute(url.pathname).kind === "notFound" ? "/" : url.pathname + url.search;
}

export function catalogUrl(location) {
  const current = location.pathname + location.search;
  if (parseRoute(location.pathname).kind === "catalog") return current;
  const background = internalUrl(location.state?.background);
  return parseRoute(background.split("?")[0]).kind === "catalog" ? background : "/";
}

export function entryState(location) {
  return {
    background: catalogUrl(location),
    from: location.pathname + location.search,
    previousState: location.state || null,
    canGoBack: true,
  };
}

export function orderPath(id, suffix = "") {
  const valid = positiveId(id);
  return valid ? `/orders/${valid}${suffix}` : "/orders";
}

export function closeDestination(location, signedIn) {
  const from = internalUrl(location.state?.from);
  const previous = parseRoute(from.split("?")[0]);
  if (previous.auth || (!signedIn && previous.protected))
    return { url: catalogUrl(location), back: false, state: null };
  if (location.state?.canGoBack && from !== location.pathname + location.search)
    return { url: from, back: true, state: location.state?.previousState || null };
  return { url: from, back: false, state: location.state?.previousState || null };
}
