# ShopEase Backend

A RESTful e-commerce backend built with Java and Spring Boot, supporting secure authentication, product management, shopping carts, inventory management and order processing.

## Tech Stack

| Technology | Purpose |
|---|---|
| Java 25 | Programming language |
| Spring Boot 4.2.0 | Backend framework |
| Spring Security | Authentication and authorization |
| JWT | Stateless authentication |
| Spring Data JPA | Database operations |
| Hibernate | Object-relational mapping |
| MySQL | Relational database |
| Maven | Dependency and build management |
| Swagger / OpenAPI | API documentation |
| JUnit and Mockito | Unit testing |

## Features

### Authentication and Security

- User registration and login
- BCrypt password hashing
- JWT authentication
- Role-based access control (ADMIN and CUSTOMER)
- Request validation
- Centralized exception handling

### Product Management

- Product creation, retrieval, update and deletion
- Category management
- Product search and filtering
- Pagination and sorting
- Inventory management

### Shopping Cart

- Add and remove products
- Update product quantities
- Automatic subtotal and total calculation
- Stock availability validation

### Order Management

- Order placement
- Customer order history
- Order details
- Order cancellation with stock restoration
- Purchase price preservation
- Administrator order status management

## Backend Architecture

The application follows a layered architecture.

```mermaid
flowchart TD
    A[Client] --> B[Spring Security]
    B --> C[Controller Layer]
    C --> D[Service Layer]
    D --> E[Repository Layer]
    E --> F[(MySQL Database)]
```

| Layer | Responsibility |
|---|---|
| Controller | Handles HTTP requests and responses |
| Service | Implements business logic and transactions |
| Repository | Performs database operations |
| Entity | Maps Java objects to database tables |
| DTO | Transfers request and response data |
| Security | Handles authentication and authorization |

## Database Design

The application uses seven relational tables.

- user
- product
- categories
- cart
- cart_item
- orders
- order_items

Foreign key relationships maintain referential integrity.

## Order Processing

During checkout, the backend validates the customer's cart,
checks inventory and calculates totals using database prices.

Order placement uses transactions and pessimistic locking
to manage concurrent inventory updates.

Product names and purchase prices are preserved in order
items to maintain historical accuracy.

### Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PLACED
    PLACED --> CONFIRMED
    CONFIRMED --> SHIPPED
    SHIPPED --> DELIVERED
    PLACED --> CANCELLED
    CONFIRMED --> CANCELLED
```

### Verified Checkout Example

A manual checkout containing two T-shirts and one pair
of shoes produced an order total of INR 2,597.

| Product | Initial Stock | After Checkout | After Cancellation |
|---|---:|---:|---:|
| T-shirt | 45 | 43 | 45 |
| Sports Shoes | 20 | 19 | 20 |

Repeated cancellation returned HTTP 409 Conflict.

## API Overview

| Module | Base Endpoint |
|---|---|
| Authentication | `/api/users` |
| Products | `/api/products` |
| Categories | `/api/categories` |
| Shopping Cart | `/api/cart` |
| Orders | `/api/orders` |
| Admin Orders | `/api/admin/orders` |

## Getting Started

### Prerequisites

- JDK 25
- MySQL Server
- Git

The Maven Wrapper is included in the repository.

### 1. Clone the repository

```bash
git clone https://github.com/Utkrshkushwaha/shopease-backend.git
cd shopease-backend
```

### 2. Create the database

```sql
CREATE DATABASE IF NOT EXISTS shopease;
```

### 3. Configure the application

Copy the example configuration using PowerShell.

```powershell
if (-not (Test-Path "src/main/resources/application.properties")) {
    Copy-Item "src/main/resources/application-example.properties" "src/main/resources/application.properties"
}
```

Configure the following environment variables.

| Variable | Description |
|---|---|
| DB_USERNAME | MySQL username |
| DB_PASSWORD | MySQL password |
| JWT_SECRET | Base64-encoded random 256-bit signing key |
| SWAGGER_ENABLED | Enable API documentation when configured |

Generate a local JWT signing key using PowerShell.

```powershell
$key = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($key)
```

Set database credentials in the same terminal.

```powershell
$credential = Get-Credential -Message "Enter MySQL credentials"
$env:DB_USERNAME = $credential.UserName
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password
$env:SWAGGER_ENABLED = "true"
```

Keep credentials and signing keys private.

### 4. Run the application

```powershell
.\mvnw.cmd spring-boot:run
```

The application runs locally on port 8080.

## API Documentation

Interactive API documentation is available through Swagger UI
when enabled.

- [Swagger UI](http://localhost:8080/swagger-ui/index.html)
- [OpenAPI Specification](http://localhost:8080/v3/api-docs)

Protected endpoints require a valid JWT Bearer token.

## Testing

The backend includes automated service-layer unit tests
using JUnit and Mockito.

| Test Suite | Tests |
|---|---:|
| ProductServiceTest | 4 |
| UserServiceTest | 3 |
| CartServiceTest | 3 |
| OrderServiceTest | 3 |
| **Total** | **13** |

Run the service unit tests using PowerShell.

```powershell
.\mvnw.cmd test "-Dtest=ProductServiceTest,UserServiceTest,CartServiceTest,OrderServiceTest"
```

Last verified result:

- Tests executed: 13
- Failures: 0
- Errors: 0
- Skipped: 0

## Error Handling

The application provides structured error responses.

| HTTP Status | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Access denied |
| 404 | Resource not found |
| 409 | Business conflict |

## Future Improvements

- React frontend
- Administrator dashboard
- Payment gateway integration
- Integration testing
- Cloud deployment

## Author

**Utkarsh Kushwaha**

B.Tech Computer Science Engineering

[GitHub](https://github.com/Utkrshkushwaha)