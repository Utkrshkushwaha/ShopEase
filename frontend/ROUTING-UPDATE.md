# ShopEase — React Router update (2 January 2027)

This patch is based on the uploaded ShopEase-Frontend.zip, after the customer profile and logout routing work. It is an overlay for the existing frontend, NOT a complete frontend replacement. It keeps the existing visual design, Spring Boot API contract, database, dependencies, assets and CSS.

## Install on Windows

1. Stop Vite with Ctrl+C. Leave Spring Boot and MySQL running.
2. Back up the current source (PowerShell):

   ```powershell
   cd D:\ShopEase\frontend
   $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
   Compress-Archive -Path .\src -DestinationPath "D:\ShopEase-frontend-backup-$stamp.zip"
   ```

3. Download the patch to Downloads and extract it directly into the existing frontend folder:

   ```powershell
   Expand-Archive -Path "$HOME\Downloads\ShopEase-Routing-Update.zip" -DestinationPath "D:\ShopEase\frontend" -Force
   npm run lint
   node --test tests/shopRoutes.test.js
   npm run build
   npm run dev
   ```

   Adjust the ZIP path if your browser downloaded it somewhere else. Do not replace the entire frontend folder or remove node_modules. The original package.json and package-lock.json are unchanged.

4. Test with your local Spring Boot backend. Use a disposable account for checkout, cancellation and password changes. Do not push until your local tests pass.

## Routes

| URL | Purpose |
|---|---|
| / | Home |
| /products | All products |
| /category/:id | Category |
| /search?q=shoes | Search |
| /products?sort=asc | Sort low to high (also supported alongside category/search/wishlist) |
| /wishlist | Wishlist |
| /product/:id | Product details |
| /login | Login |
| /register | Registration |
| /forgot-password | Password recovery |
| /profile | Profile |
| /change-password | Change password |
| /cart | Cart |
| /checkout | Checkout |
| /orders | Order history |
| /orders/:id | Order details |
| /orders/:id/cancel | Order-cancellation confirmation (opening URL never cancels) |
| /orders/:id/success | Receipt (loads an existing order; refreshing never places another) |
| /admin | Admin dashboard (orders by default) |
| /admin/orders | Admin order list |
| /admin/orders/:id | Admin order detail/status editor |
| /admin/products | Product management |
| /admin/products/add | New product |
| /admin/products/edit/:id | Edit product |
| /admin/categories | Category management |
| /admin/categories/add | New category |
| /admin/categories/edit/:id | Existing category image editor |
| Unknown/malformed paths | Client-side page-not-found view |

No user-management screen was added: the existing admin components only manage orders, products and categories. Admin internal tab/editor transitions replace the current dashboard history entry so browser Back leaves the dashboard; close-details returns to the appropriate list. The existing modal interfaces are retained. Private routes send guests to login and restore the requested destination after successful login. A customer account cannot access the admin dashboard UI; Spring Security must still enforce all protected backend endpoints.

## Main architectural changes

- src/routes/shopRoutes.js: centralized route parsing, guard metadata, background catalog and internal return URL helpers. Rejects malformed numeric IDs and external/unknown return URLs.
- src/features/cart/useShopping.js: URL is the source of truth for shopping panels. Read-only route loads are separate from explicit mutations. Handles sign-out, expired tokens, cart refresh, checkout, order history, details and cancellation.
- src/features/cart/session.js: JWT claim reading, expiry checking and optional local-only session storage.
- src/App.jsx: catalog and product views derive from the URL. Shopping dialogs render from the route. Search and sort survive browser history; unknown URLs show a 404 view. Eliminates the prior setInput effect warning.
- Navbar.jsx: local search input state keyed by catalog URL, no synchronous state update in an effect.
- ShoppingPanel.jsx: safe loading and failure rendering, empty checkout guard, order/admin rendering.
- AdminDashboard.jsx: URL-driven tabs and CRUD editor screens using the existing UI and API.
- ShoppingAssistant.jsx, useWishlist.js: expiry and product navigation now use the same shopping hook.

## Session behavior and security

By default, the JWT remains in memory. Public deployments do NOT store authentication tokens in browser storage. Closing or refreshing a public page requires login again for private routes. Logout clears all client session state and goes to /login. Existing bearer tokens are used for authenticated API requests, and the server remains the authorization authority.

Optional local test-account refresh persistence is explicitly gated by both a Vite environment flag AND a loopback hostname. To try it, stop Vite, then run:

```powershell
$env:VITE_DEV_PERSIST_SESSION = "true"
npm run dev
```

This allows a valid test token to survive refresh within the same tab; the client validates it against /users/profile before showing protected content. To disable, stop Vite, remove the flag, then restart:

```powershell
Remove-Item Env:VITE_DEV_PERSIST_SESSION -ErrorAction SilentlyContinue
npm run dev
```

Use local disposable test accounts only. Do not enable this in production and do not store real credentials in frontend environment files. Web Storage is accessible to JavaScript and does not provide HttpOnly protection. Full production-grade persistent authentication requires a coordinated backend cookie/session or BFF implementation, including appropriate CSRF/CORS and logout handling. This patch does not modify Spring Boot, so it does not introduce that backend feature or revoke issued JWTs on logout.

Reference: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html

## Render and Docker deployment

The uploaded nginx.conf already has:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

It also preserves the /api/ proxy location. No nginx edits are necessary for the existing Docker setup. For a Render **Static Site** frontend, before deploying, add or verify the following dashboard Redirects/Rewrites rule:

- Source: /*
- Destination: /index.html
- Action: Rewrite (not Redirect)

This serves the React entry point without replacing the browser route, including when visiting or refreshing deep links. Keep your existing VITE_API_BASE_URL setting and frontend publish directory (dist). The dashboard itself was not changed by this patch.

References: https://render.com/docs/redirects-rewrites and https://render.com/docs/deploy-create-react-app#using-client-side-routing

## Verification completed in an isolated copy

- npm ci succeeded with the uploaded lockfile.
- npm run lint passed without detected code warnings/errors.
- npm run build passed in default and local test-account modes.
- node --test tests/shopRoutes.test.js — 6/6 tests passed.
- Chromium integration checks with a simulated API: catalog/category/search/sort; product deep link and refresh; login errors and auth links; guest cart/login return; cart add/update/history/refresh; checkout and one-time placement; receipt refresh; order details/cancellation/history; profile/password/logout; admin denial; successful password change; admin list/editor links and refresh; expired token and malformed/unavailable products. Ten grouped scenarios passed, with no uncaught browser page errors.
- A separate default-build browser check verified that JWTs were not persisted and protected routes redirected after refresh.

The real Spring Boot/MySQL server, email OTP delivery, admin writes and live Render deployment were not used or modified. Validate locally before committing.

Optional mock browser tests require Python Playwright and Chromium. For the local demo build set VITE_DEV_PERSIST_SESSION=true before npm run build; tests/mock-routing.py runs the simulated API suite. Set CHROMIUM_PATH to the executable path on your system. Build WITHOUT the flag and run tests/mock-routing.py --memory-only for the default mode check. These tests do not need real credentials or the real backend.

## Final local checklist

- [ ] All catalog links and search/sort work.
- [ ] Product, cart and profile X buttons and browser Back/Forward work.
- [ ] Guest cart links lead to login and return to cart after sign-in.
- [ ] Registration, incorrect password, password change, recovery and logout work.
- [ ] With optional local test mode enabled, refresh cart/profile/checkout preserves the signed-in test session.
- [ ] Checkout uses valid cart data; receipt refresh creates no duplicate order.
- [ ] Order history, cancellation and admin paths work with appropriate accounts.
- [ ] Customer accounts are denied admin access.
- [ ] Invalid links show a useful error or 404.
- [ ] Run lint, unit tests and production build again (remove the local demo flag before shipping).
- [ ] Verify the Render rewrite and deployed deep links after deployment.

After real local verification, stage only the intended files, commit and push on main as agreed. Update the existing project's main architecture, security, API, deployment and interview documentation with this routing supplement; the earlier Markdown archive has not been overwritten.
