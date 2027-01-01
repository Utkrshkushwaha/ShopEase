# ShopEase

**[Open the live store](https://shopease-ssr8.onrender.com/) Â· [Browse the products API](https://shopease-backend-4ki9.onrender.com/api/products) Â· [Run locally](#run-locally)**

![Java 25](https://img.shields.io/badge/Java-25-172a46) ![Spring Boot 4](https://img.shields.io/badge/Spring_Boot-4-38742a) ![React 19](https://img.shields.io/badge/React-19-096681) ![TiDB Cloud](https://img.shields.io/badge/TiDB-Cloud-b83c16)

ShopEase is a full-stack e-commerce demo with a React storefront and a Spring Boot API. Ask Gemini for products within a budget, check stock and place a demo order. Administrators manage the catalogue, inventory and order status.

> **Try it** Â· Browse without signing in, or create a customer account to use the assistant and checkout. Use a sample delivery address. Checkout creates a demo order without collecting payment. The first request may take longer while the backend starts.

![ShopEase storefront with search, a footwear campaign and five product categories](docs/screenshots/store.png)

[Shopping assistant](#shopping-assistant) Â· [Checkout](#what-happens-at-checkout) Â· [Architecture](#architecture) Â· [Performance](#performance) Â· [API guide](#api-guide) Â· [Tests](#tests)

## Shopping assistant

A customer can ask **â€œWhich products under â‚¹2,000 are in stock?â€** and open a product directly from the answer. In the example below, the assistant suggests Sports Shoes at â‚¹1,499 and a cotton T-shirt at â‚¹549.

<p align="center">
  <img src="docs/screenshots/mobile.png" width="35%" alt="Mobile homepage with a compact assistant beside search">
  &nbsp;&nbsp;
  <img src="docs/screenshots/assistant.png" width="35%" alt="ShopEase AI comparing two products under â‚¹2,000 with links to the product details">
</p>

1. React sends the signed-in customer's question to `POST /api/ai/chat` with a bearer token.
2. Spring Security verifies the token. The backend reads up to **20 products, lowest price first**, from the catalogue database. It finishes the database read before calling Gemini.
3. Gemini receives the question and a snapshot of public product names, categories, prices, availability and descriptions. The API key stays on the server.
4. React matches product names in the answer against the loaded products and displays links to their details.

Each question stands alone. On larger catalogues, the assistant sees only a subset of products. Customers should avoid entering private details in chat. The checkout service independently verifies stock and prices.

## Customer and administrator workflows

| Area | What users can do |
| --- | --- |
| Discovery | Search by name, filter by category, sort by price and inspect product images. |
| Wishlist | Save product IDs in the browser as a guest or keep an account-specific wishlist after signing in. |
| Account | Edit a name, mobile number and delivery address. Change a password or recover access with an emailed one-time code. |
| Checkout | Adjust quantities, review the server-calculated total, use a saved address and view order history. |
| Administration | Manage products, categories, images and inventory. Review orders and advance their status. |

### Store administration

![Live admin dashboard displaying catalogue counts and a cancelled demo order](docs/screenshots/admin.png)

New accounts receive the `CUSTOMER` role. A trusted database administrator can grant `ADMIN` to a verified account. Sign in again after a role change. Spring Security enforces access to admin operations on the server.

### What happens at checkout?

The backend identifies the customer from the JWT, loads the cart and locks inventory records while checking stock. It calculates the total from database prices, saves the product name and unit price on each order item, then clears the cart. Later catalogue edits leave the recorded purchase prices intact.

The normal order sequence is **PLACED â†’ CONFIRMED â†’ SHIPPED â†’ DELIVERED**. Customers can cancel a placed or confirmed order. Cancellation restores stock once.

For example, the live checkout test used two T-shirts at â‚¹549 each. The order history showed a total of **â‚¹1,098** and reflected the cancellation.

## Architecture

```mermaid
flowchart TD
    UI["React + Vite on Render"] -->|HTTPS and JSON| API["Spring Boot on Render Â· Docker"]
    API --> Security["Spring Security Â· JWT and roles"]
    Security --> Services["Controllers and services"]
    Services --> JPA["Spring Data JPA Â· Hibernate"]
    JPA --> DB[("TiDB Cloud Â· MySQL compatible")]
    Services -->|Question and catalogue snapshot| AI["Google Gemini API"]
    Services -->|Recovery code over HTTPS| Mail["Brevo transactional email"]
```

### Deployment

| Component | How it runs |
| --- | --- |
| Frontend | Render serves the Vite build. Set `VITE_API_BASE_URL` to the backend URL ending in `/api` at build time. |
| Backend | Render builds the [backend Dockerfile](backend/Dockerfile). The [production profile](backend/src/main/resources/application-prod.properties) reads environment variables. Set `FRONTEND_URL` to the exact storefront origin for CORS. |
| Database | Local development uses MySQL 8. Production uses TiDB Cloud over TLS. The [custom Hibernate dialect](backend/src/main/java/com/utkrsh/shopease/config/TiDBDialect.java) disables alias-specific lock clauses while preserving pessimistic locking. |
| Password recovery | Production sends a five-minute code through Brevo's HTTPS API. Local development uses SMTP. The backend stores a hash of the code and limits retries. |

Use the [environment template](.env.example) for configuration names. Keep database passwords, signing keys and API credentials in server-side secrets. Only public configuration belongs in the frontend build.

### Codebase

| Directory | Responsibilities | Technologies |
| --- | --- | --- |
| [frontend](./frontend) | Storefront, account screens, admin tools and assistant | React 19, JavaScript, CSS, Lucide, Vite |
| [backend](./backend) | REST endpoints, authorization, transactions and integrations | Java 25, Spring Boot 4, Spring Security, Maven Wrapper |
| [Backend tests](./backend/src/test/java) | Service behaviour and application startup | JUnit, Mockito, Spring Boot Test |

**Data model.** A category groups products. A cart belongs to a customer and holds product quantities. Wishlist entries associate users with products. Each order belongs to a customer and contains order items with purchase-time prices.

**Account security.** BCrypt hashes passwords. The backend checks each signed JWT against the user's current role and token version. Changing a password increments that version, invalidating older sessions. Login attempts are rate-limited. The profile API returns only name, email, phone and address.

## Performance

The hero image offers 420, 768, 1152 and 1536 pixel widths. The browser selects a source for the screen and prioritizes the image. Five placeholder tiles reserve space for the current categories while the API responds.

[PageSpeed Insights report](https://pagespeed.web.dev/analysis/https-shopease-ssr8-onrender-com/1g2ij03wmi4xxtmlyxuhna?form_factor=mobile) Â· Homepage tested on 1 January 2027 after deployment of `820c62d`.

| Lighthouse metric | Mobile | Desktop |
| --- | ---: | ---: |
| Performance | 100 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |
| Largest Contentful Paint | 1.3 s | 0.4 s |
| Total Blocking Time | 0 ms | 0 ms |
| Cumulative Layout Shift | 0 | 0 |

These are results from a single lab run. Real-user data was unavailable. Results can vary by device, network and server startup time.

## Run locally

The following commands use Windows PowerShell. Install Git, JDK 25, Node.js 24 with npm, and MySQL 8. The Maven Wrapper is included.

### 1. Clone and configure

```powershell
git clone https://github.com/Utkrshkushwaha/ShopEase.git
Set-Location ShopEase
Set-Location backend
$local = "src/main/resources/application.properties"
if (!(Test-Path $local)) {
    Copy-Item "src/main/resources/application-example.properties" $local
}
```

Run this in MySQL Workbench with an account that can create databases.

```sql
CREATE DATABASE IF NOT EXISTS shopease;
```

Give a local application user access to the `shopease` database. The development configuration uses Hibernate schema updates, so the user needs permission to create and alter tables as well as read and write data.

### 2. Set backend environment variables

Review the [configuration template](./backend/src/main/resources/application-example.properties). Keep credentials out of Git and frontend environment variables.

| Variable | Purpose |
| --- | --- |
| `DB_USERNAME`, `DB_PASSWORD` | MySQL credentials used by the example configuration |
| `JWT_SECRET` | Base64-encoded random signing key of at least 32 decoded bytes |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | SMTP credentials for password recovery |
| `GEMINI_API_KEY` | Server-side API key for shopping assistance |
| `GEMINI_MODEL` | Optional model override |
| `SWAGGER_ENABLED` | Set to `true` for local API exploration |

For a first run, enter credentials in the backend terminal. The prompts keep passwords and the API key out of shell history. The example generates a session key only when one is missing.

```powershell
$db = Get-Credential -Message "Local MySQL account"
$env:DB_USERNAME = $db.UserName
$env:DB_PASSWORD = $db.GetNetworkCredential().Password

if (!$env:JWT_SECRET) {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $env:JWT_SECRET = [Convert]::ToBase64String($bytes)
}

$mail = Get-Credential -Message "SMTP email address and app password"
$env:MAIL_USERNAME = $mail.UserName
$env:MAIL_PASSWORD = $mail.GetNetworkCredential().Password
$key = Read-Host "Gemini API key" -AsSecureString
$env:GEMINI_API_KEY = [System.Net.NetworkCredential]::new("", $key).Password
$env:SWAGGER_ENABLED = "true"
.\mvnw.cmd spring-boot:run
```

These variables last for the terminal session. A new signing key invalidates existing tokens. For repeat use, load a stable key from a private credential store.

### 3. Start the frontend

Open a second PowerShell terminal at the repository root.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open [ShopEase](http://localhost:5173). The frontend uses [the local API](http://localhost:8080/api/products) by default. An empty database can return `[]`. Add categories and products through an administrator account to populate the storefront.

## API guide

Explore the [local Swagger UI](http://localhost:8080/swagger-ui/index.html) when enabled. For authenticated endpoints, send the token returned by login in the `Authorization` header as `Bearer <token>`.

| Access | Method and path | Purpose |
| --- | --- | --- |
| Public | `GET /api/products/search/page?keyword=shoes&page=0&size=5&sortBy=price&direction=asc` | Search and sort products |
| Public | `POST /api/users/register`, `POST /api/users/login` | Register or obtain a JWT |
| Public | `POST /api/users/forgot-password`, `POST /api/users/reset-password` | Request and redeem a recovery code |
| Signed in | `GET /api/users/profile`, `PUT /api/users/profile` | Read or edit personal details |
| Signed in | `PUT /api/users/change-password` | Verify the current password and replace it |
| Signed in | `GET /api/wishlist`, `GET /api/cart` | Retrieve saved products or the cart |
| Signed in | `POST /api/orders/place`, `GET /api/orders/history` | Place and review orders |
| Signed in | `POST /api/ai/chat` | Ask a catalogue question |
| Admin | `GET /api/admin/orders`, `PUT /api/admin/orders/{orderId}/status` | Review orders and update status |

## Tests

Run these commands from the repository root with the backend environment configured and MySQL available. Use a separate local test database when running tests against disposable data.

```powershell
Push-Location backend
.\mvnw.cmd clean test
Pop-Location
Push-Location frontend
npm run lint
npm run build
npm audit
Pop-Location
```

The latest recorded local run passed **37 backend tests** with no skips. The frontend production build passed and Oxlint reported zero warnings and errors. Manual checks on the deployed store covered password recovery and login, Gemini recommendations, order placement and cancellation, and admin catalogue changes.

## Author

[Utkrsh Kushwaha](https://github.com/Utkrshkushwaha) Â· B.Tech, Computer Science and Engineering
