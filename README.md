# ShopEase Backend

A Java e-commerce REST API for browsing products, managing a shopping cart and placing orders. Customers can review their purchases and cancel eligible orders. Administrators can create product categories.

**Project status** · Core backend implemented.
Admin product management, order management, role-based
authorization, input validation and structured error
handling are implemented. Testing and improvements continue.

## What happens at checkout?

ShopEase reads the customer ID from the verified JWT and loads that customer's cart. The backend checks stock and calculates the total using prices from MySQL. It saves the product name and unit price with each order item so later catalogue changes leave the purchase history intact.

In a manual checkout test, two ₹549 T-shirts and one ₹1,499 pair of shoes produced a **₹2,597** order.

| Product | Before checkout | After checkout | After cancellation |
|---|---:|---:|---:|
| T-shirt | 45 | 43 | 45 |
| Sports shoes | 20 | 19 | 20 |

Checkout emptied the cart. Cancelling the order restored stock, and a second cancellation returned `409 Conflict`.

## Technology and architecture

| Area | Tools |
|---|---|
| Runtime and build | Java 25, Spring Boot 4.2.0, Maven Wrapper |
| REST API | Spring Web MVC, request and response DTOs |
| Persistence | Spring Data JPA, Hibernate, MySQL |
| Security | Spring Security, BCrypt, signed JWTs and role-based access |
| Manual verification | Postman and MySQL Workbench |

Controllers handle HTTP requests. Services apply business rules and manage transactions. Repositories read and write records through JPA. See the [architecture notes](ARCHITECTURE.md) for more background.

| Tables | Relationship |
|---|---|
| `categories`, `product` | Many products can share a category. |
| `user`, `cart`, `cart_item` | Each cart belongs to a customer. Each item links a product to a quantity. |
| `orders`, `order_items` | Each order belongs to a customer. Its items retain the purchase prices. |

## Run locally on Windows

Install JDK 25 and start MySQL. Open PowerShell in the cloned project folder containing `pom.xml` and `mvnw.cmd`. The Maven Wrapper downloads build dependencies on the first run.

### 1. Create the database

Run this in MySQL Workbench using an account with database creation privileges.

```sql
CREATE DATABASE IF NOT EXISTS shopease;
```

Use a local application account with permission to create and update tables and read and write data in `shopease`. The development template enables Hibernate schema updates.

### 2. Configure the application

Copy the [configuration template](src/main/resources/application-example.properties) once. The following command preserves any existing local configuration.

```powershell
$localConfig = 'src/main/resources/application.properties'
if (-not (Test-Path $localConfig)) {
    Copy-Item 'src/main/resources/application-example.properties' $localConfig
}
```

The template expects three environment variables. Set them in the same PowerShell window you will use to start the server.

```powershell
$credential = Get-Credential -Message 'Enter your local MySQL username and password'
$env:DB_USERNAME = $credential.UserName
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password

$key = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($key)
```

Keep these values private. The variables last for the current terminal session. Generating a new key invalidates tokens signed with the previous key.

### 3. Start the API

```powershell
.\mvnw.cmd spring-boot:run
```

Leave the terminal running. Open [the product catalogue](http://localhost:8080/api/products) in a browser. A fresh database can return `[]` until you add data.

## Try the API

The local base URL is `http://localhost:8080`. In Postman, use **Body → raw → JSON** for JSON requests. For protected routes, choose **Authorization → Bearer Token** and paste the token returned by login.

### Search and sort

```http
GET /api/products/search/page?keyword=shoes&page=0&size=5&sortBy=price&direction=asc
```

Pages start at zero. Page size ranges from 1 to 100. Sort by `id`, `name` or `price` in `asc` or `desc` order. The response includes `content`, `totalElements` and `totalPages`. An empty keyword returns `400`. A valid search with no matches returns an empty result.

### Register and sign in

Send `POST /api/users/register` with your own local test details. Replace the password placeholder before sending.

```json
{
  "name": "Demo Customer",
  "email": "demo@example.com",
  "password": "<choose a local test password>"
}
```

Send `POST /api/users/login` with the same email and password. Use the returned token with `GET /api/users/me` to verify the authenticated customer ID.

Registration assigns `CUSTOMER` on the server. A trusted database administrator can assign `ADMIN` to a verified account. Sign in again after a role change to obtain a token with the updated role.

## Endpoint reference

### Public routes

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/users/register` | Register a customer |
| POST | `/api/users/login` | Obtain a JWT |
| GET | `/api/categories` | List categories |
| GET | `/api/products` | List products |
| GET | `/api/products/{id}` | View a product |
| GET | `/api/products/search?keyword=shirt` | Search by part of a name, ignoring case |
| GET | `/api/products/category/{categoryId}` | Filter by category |
| GET | `/api/products/page` | Page and sort the catalogue |
| GET | `/api/products/search/page?keyword=shirt` | Page through search results |
| GET | `/api/products/category/{categoryId}/page` | Page through a category |

### Authenticated routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/users/me` | Check the signed-in identity |
| GET | `/api/cart` | View items, subtotals and total |
| POST | `/api/cart/add` | Add a product and quantity |
| PUT | `/api/cart/update` | Change a quantity |
| DELETE | `/api/cart/remove/{productId}` | Remove a product |
| POST | `/api/orders/place` | Check out with a shipping address |
| GET | `/api/orders/history` | List the customer's orders |
| GET | `/api/orders/{orderId}` | View an order and its items |
| PUT | `/api/orders/{orderId}/cancel` | Cancel an eligible order |

### Admin Routes

All administrative endpoints require a valid JWT with
the ADMIN role.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/categories` | Create category |
| POST | `/api/products` | Create product |
| PUT | `/api/products/{id}` | Update product |
| DELETE | `/api/products/{id}` | Delete product |
| GET | `/api/admin/orders` | View all orders |
| GET | `/api/admin/orders/{orderId}` | View order details |
| PUT | `/api/admin/orders/{orderId}/status` | Update order status |

## Order Lifecycle

PLACED → CONFIRMED → SHIPPED → DELIVERED

Cancellation is supported during PLACED and CONFIRMED
states, with automatic inventory restoration.

## Validation and Error Handling

- Jakarta Bean Validation
- Centralized exception handling
- Custom JWT authentication error responses
- Role-based access restrictions
- Product and inventory validation
- Order status transition validation

## API Response Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Business conflict |

## Development roadmap

- Restrict product creation, updates and deletion to admins.
- Add admin order status management.
- Standardize validation errors and add automated integration tests.
- Connect a React storefront.

