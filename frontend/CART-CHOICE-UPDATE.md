# ShopEase — Optional cart navigation

Apply after the personalized notification update (commit dc0c3ea).
This patch changes only frontend sources and the existing mock integration test.
No new packages, backend endpoints, database changes or settings are required.

## Behavior

- Successful Add to cart keeps the current product open with its original URL and selected quantity.
- The cart badge updates using the cart returned by the backend.
- A success toast shows a View cart button. Clicking it dismisses the toast and opens /cart via the existing route handling.
- Ignoring or dismissing the toast leaves the product open. The cart is still accessible from the navbar after closing the product details.
- The toast retains the existing 4.5-second timeout.
- Rejected adds show existing errors. If an add or subsequent cart read cannot be confirmed, stay on the product and advise checking the cart before trying again; the badge retains its last verified count until the cart is opened. Session expiry continues to require signing in.
- Cart quantity and remove actions, other success messages, authenticated routes, and checkout remain unchanged.

## Local verification

From D:\ShopEase\frontend:

```powershell
npm run lint
node --test tests/shopRoutes.test.js
npm run build
```

Start the regular frontend (npm run dev) and Spring Boot if not already running.
Verify the product URL stays unchanged on add, the badge increases, clicking View cart
opens /cart, dismissing or ignoring it does not open the cart, and checkout still works.

The optional Python Playwright smoke test uses a mock backend and tests mobile layout,
repeated adds, invalid/ambiguous requests, auto-dismiss, cart history and checkout.
Its persistence setting is for local test accounts only; use the default build for
production.
