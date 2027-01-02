# ShopEase — Action notifications

Apply this patch to the frontend after the React Router update (commit c436610).
It contains only changed/new frontend sources and the updated mock integration test.
No new npm packages, backend endpoints, migrations or environment variables.

## Behavior

| Successful action | Notification |
| --- | --- |
| Sign in | Welcome back, [first name]! |
| Registration | Welcome to ShopEase! |
| Sign out | Signed out successfully |
| Add to cart | Product added to cart |
| Remove from cart | Product removed |
| Profile update | Profile updated successfully |
| Order placement | Order placed successfully |
| Password change or recovery | Password changed successfully |

Notifications appear for 4.5 seconds, can be dismissed with X, and remain visible
through route changes (including native modal dialogs). The existing account
instructions, error messages and wishlist notices stay available. Refreshing or
restoring an existing session does not replay success notifications. Cart
notifications are shown after the mutation and confirmation of the updated cart;
unconfirmed requests use the existing error/retry flow rather than a success toast.
Login uses the first name from the authenticated profile.

## Verify locally

From the frontend directory:

```powershell
npm run lint
node --test tests/shopRoutes.test.js
npm run build
npm run dev
```

Start Spring Boot in a separate terminal with its usual local configuration.
Check each of the eight notifications while completing the corresponding action.
Also test an incorrect password, duplicate registration, and browser refresh.
The optional Python Playwright test uses a mocked API, not real accounts/orders.
For that test only, use a build with VITE_DEV_PERSIST_SESSION=true, as described
in the test header. Never enable that setting for a real deployment.

Once local testing passes, commit the patch and push main to trigger deployment.
