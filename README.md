# ShopEase

A full-stack e-commerce application built with React, Spring Boot
and MySQL, featuring JWT authentication, role-based authorization,
product discovery, inventory management and order processing.

## Features

### Customer
- Account registration and secure login
- Product search, sorting and category filtering
- Product details and image previews
- Shopping cart and quantity management
- Account-specific persistent wishlists
- Checkout and order history
- Order cancellation with inventory restoration

### Administrator
- Role-protected administration dashboard
- Product creation, editing and deletion
- Category management
- Product and category image uploads
- Customer order management
- Order status updates

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS, Vite |
| Backend | Java 25, Spring Boot, Spring MVC |
| Database | MySQL, Spring Data JPA, Hibernate |
| Security | Spring Security, JWT, BCrypt |
| Testing | JUnit, Mockito, Postman |
| API Documentation | Swagger UI, OpenAPI |
| Development | Git, GitHub, Maven, npm |

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] <-->|REST API and JSON| B[Spring Security]
    B --> C[REST Controllers]
    C --> D[Service Layer]
    D --> E[Repository Layer]
    E <--> F[(MySQL)]
```

## Engineering Highlights

- Stateless JWT authentication and role-based authorization.
- Server-side price calculation and inventory validation.
- Transactional checkout with pessimistic locking.
- Historical purchase price preservation.
- Centralized exception handling and request validation.
- Database-backed image storage.
- User-specific wishlists with duplicate prevention.

## Project Structure

| Directory | Description |
|---|---|
| [backend](./backend) | Spring Boot REST API |
| [frontend](./frontend) | React web application |

## Getting Started

### Prerequisites

- Java 25
- Node.js 24
- MySQL
- Git

### Clone the repository

```bash
git clone https://github.com/Utkrshkushwaha/ShopEase.git
cd ShopEase
```

### Backend

Follow the [backend setup guide](./backend/README.md)
to configure MySQL and JWT environment variables.

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### Frontend

Open another terminal from the repository root.

```bash
cd frontend
npm ci
npm run dev
```

## Local Application URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |

## Testing

Backend tests from the backend directory:

```powershell
.\mvnw.cmd clean test
```

Frontend checks from the frontend directory:

```bash
npm run lint
npm run build
```

## Project Status

Core customer and administrative workflows are implemented.
Checkout supports demonstration orders without real payment processing.

## Author

**Utkarsh Kushwaha**

B.Tech Computer Science and Engineering

[GitHub Profile](https://github.com/Utkrshkushwaha)
