# ShopEase

A full-stack store built with **React, Spring Boot and MySQL**. Shoppers can ask Gemini for recommendations within a budget, open a matching product and place an order. Administrators manage the catalogue, inventory and order status from a separate dashboard.

[Shopping assistant](#shopping-assistant) · [Architecture](#architecture) · [Run locally](#run-locally) · [API guide](#api-guide) · [Tests](#tests)

![ShopEase storefront with search, a footwear campaign and five product categories](docs/screenshots/store.png)

> Checkout creates demonstration orders. ShopEase does not collect card details or process payments. Screenshots use sample data and a simulated assistant response.

## Shopping assistant

A customer can ask **“Which products under ₹2,000 are in stock?”** and open a product directly from the answer. In the example below, the assistant suggests Sports Shoes at ₹1,499 and a cotton T-shirt at ₹549.

<p align="center">
  <img src="docs/screenshots/mobile.png" width="35%" alt="Mobile homepage with a compact assistant beside search">
  &nbsp;&nbsp;
  <img src="docs/screenshots/assistant.png" width="35%" alt="ShopEase AI comparing two products under ₹2,000 with links to the product details">
</p>

1. React sends the signed-in customer's question to `POST /api/ai/chat` with a bearer token.
2. Spring Security verifies the token. The backend reads up to **20 products, lowest price first**, from MySQL. It finishes the database read before calling Gemini.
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

![Admin dashboard displaying catalogue counts and four orders in different states](docs/screenshots/admin.png)

New accounts receive the `CUSTOMER` role. A trusted database administrator can grant `ADMIN` to a verified account. Sign in again after a role change. Spring Security enforces access to admin operations on the server.

### What happens at checkout?

The backend identifies the customer from the JWT, loads the cart and locks inventory records while checking stock. It calculates the total from database prices, saves the product name and unit price on each order item, then clears the cart. Later catalogue edits leave the recorded purchase prices intact.

The normal order sequence is **PLACED → CONFIRMED → SHIPPED → DELIVERED**. Customers can cancel a placed or confirmed order. Cancellation restores stock once.

A manual checkout of two ₹549 T-shirts and one ₹1,499 pair of shoes produced a **₹2,597** order.

| Product | Starting stock | After checkout | After cancellation |
| --- | ---: | ---: | ---: |
| T-shirt | 45 | 43 | 45 |
| Sports shoes | 20 | 19 | 20 |

A second cancellation returned `409 Conflict`.

## Architecture

```mermaid
flowchart TD
    UI["React storefront and admin UI"] -->|HTTP and JSON| Sec["Spring Security"]
    Sec --> API["REST controllers and validation"]
    API --> Services["Application services"]
    Services --> Data["Spring Data JPA and Hibernate"]
    Data --> DB[(MySQL)]
    Services -->|Question and catalogue snapshot| AI["Gemini API"]
    Services -->|Password recovery| SMTP["SMTP mail server"]
```

| Directory | Responsibilities | Technologies |
| --- | --- | --- |
| [frontend](./frontend) | Storefront, account screens, admin tools and assistant | React 19, JavaScript, CSS, Lucide, Vite |
| [backend](./backend) | REST endpoints, authorization, transactions and integrations | Java 25, Spring Boot 4, Spring Security, Maven Wrapper |
| [Backend tests](./backend/src/test/java) | Service behaviour and application startup | JUnit, Mockito, Spring Boot Test |

**Data model.** A category groups products. A cart belongs to a customer and holds product quantities. Wishlist entries associate users with products. Each order belongs to a customer and contains order items with purchase-time prices.

**Account security.** BCrypt hashes passwords. The backend checks each signed JWT against the user's current role and token version. Changing a password increments that version, invalidating older sessions. Login attempts are rate-limited. The profile API returns only name, email, phone and address.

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

At commit `44ec9d5`, all **37 backend tests** passed with no skips. The frontend production build succeeded and Oxlint reported zero warnings and errors. These checks cover service logic, catalogue preparation and application startup. Live email delivery and external AI responses require separate verification.

## Author

[Utkarsh Kushwaha](https://github.com/Utkrshkushwaha) · B.Tech, Computer Science and Engineering
