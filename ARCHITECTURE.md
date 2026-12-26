# ShopEase — System Architecture

> Java Full Stack E-commerce Project | Day 5 | 13 December 2026
> Learning document and architecture reference. The planned design is not a claim that all features have been implemented.

## 1. What is software architecture?

Software architecture describes how the major parts of an application are organized, what responsibilities they have, and how they communicate. Think of it as a building blueprint: before building rooms, we decide where they belong and how they connect.

- **Why:** To organize the application before adding more features.
- **How:** Divide the system into components, assign responsibilities and define communication paths.
- **Where:** E-commerce websites, banking applications, hospital systems and other software projects.
- **Importance:** Makes code easier to understand, test, maintain and extend.

ShopEase uses a planned **three-tier architecture** (presentation, application and data) with a layered Spring Boot backend. It is intended to be a modular monolithic backend, not microservices: one Spring Boot application contains the business modules.

## 2. Planned system architecture

```mermaid
flowchart TD
    U[Customer or Admin] --> F[React frontend - planned]
    F -->|HTTP REST request - planned| C[Controller - planned]
    P[Postman - installed] -->|API testing - planned| C
    C --> S[Service - planned]
    S --> R[ProductRepository - created]
    R --> H[Spring Data JPA and Hibernate]
    E[Product entity - created] -. mapping metadata .-> H
    H --> J[MySQL JDBC driver]
    J --> D[(MySQL shopease - connected)]
    D -. result .-> J
    J -. result .-> H
    H -. result .-> R
    R -. result .-> S
    S -. result .-> C
    C -. JSON HTTP response .-> F
```

Plain-text alternative (works in any Markdown viewer):

```text
Customer / Admin
       |
React frontend                 [planned]
       | HTTP / JSON
REST Controller                [planned]
       |
Service (business logic)       [planned]
       |
ProductRepository              [created]
       |
Spring Data JPA / Hibernate    [configured]
       | JDBC driver
MySQL: shopease.product        [verified]
```

The Product entity defines the mapping used by Hibernate; it is not a separate network service or a mandatory hop through which every request travels.

## 3. What each layer does (our four learning rules)

| Component | Why we use it | How it works | Where in ShopEase | Importance |
|---|---|---|---|---|
| React frontend | Provide a user interface | Renders components and sends HTTP requests | Product pages, cart, checkout (planned) | Lets customers interact with the application |
| REST controller | Receive API requests | Maps HTTP methods and paths to Java methods; returns responses | ProductController.java (planned) | Separates HTTP handling from business logic |
| Service | Apply business rules | Calls repositories and validates operations | ProductService.java (planned) | Keeps rules centralized and testable |
| Repository | Access persistent data | Spring Data JPA supplies an implementation of our interface | ProductRepository.java | Avoids repetitive CRUD code |
| Entity | Represent persistent records | JPA annotations define how Java fields map to database columns | Product.java | Connects our object model to relational data |
| Hibernate | Implement JPA and ORM | Translates persistence operations into SQL and maps results back to objects | Product persistence | Reduces manual SQL and mapping code |
| JDBC driver | Communicate with MySQL | Sends SQL and receives results using database connections | MySQL Connector/J | Enables Java-to-database communication |
| MySQL | Store data persistently | Organizes records in tables and executes SQL | shopease database | Preserves data across application restarts |

## 4. What we have actually built (Day 5)

```mermaid
flowchart LR
    A[Spring Boot main class] --> B[Auto-configuration]
    P[pom.xml dependencies] --> B
    C[application.properties] --> B
    B --> H[Hibernate]
    E[Product.java] --> H
    R[ProductRepository.java] -. repository setup .-> H
    H --> J[JDBC driver]
    J --> D[(MySQL product table)]
    W[MySQL Workbench] -->|SHOW TABLES / DESCRIBE| D
```

- Spring Boot project generated with Maven, Java 25, Spring Web, Spring Data JPA, MySQL Driver and DevTools.
- MySQL database `shopease` created and connection configured.
- Product entity and its getters/setters created; ProductRepository interface created.
- Backend startup reported successful in approximately 21.3 seconds.
- `SHOW TABLES` and `DESCRIBE product` confirmed the product table and all five columns.
- Primary key and auto-increment attributes still need explicit confirmation in MySQL.
- No REST endpoint, product CRUD operation, service, controller or React frontend has been tested or completed yet.

## 5. Current project folder structure

The relevant package spelling shown in your latest VS Code screenshots is `com.utkrsh.shopease`. Earlier planning used a different spelling; follow the actual package in your files.

```text
shopease-backend/                 (Maven project root)
├── .mvn/                        Maven Wrapper configuration
├── src/
│   ├── main/
│   │   ├── java/com/utkrsh/shopease/
│   │   │   ├── ShopeaseBackendApplication.java
│   │   │   ├── Product.java
│   │   │   └── ProductRepository.java
│   │   └── resources/
│   │       ├── static/
│   │       ├── templates/
│   │       └── application.properties
│   └── test/                    Test code
├── target/                      Generated build output
├── .gitignore
├── .gitattributes
├── HELP.md
├── mvnw
├── mvnw.cmd
├── pom.xml
└── ARCHITECTURE.md               Suggested location for this document
```

Later, we can organize classes into entity, repository, service and controller packages. For now, keeping them in the existing base package is sufficient for learning.

## 6. Important backend files and concepts

| File / concept | Purpose |
|---|---|
| pom.xml (Project Object Model) | Declares dependencies, project metadata and build settings; Maven resolves libraries and builds the application. |
| Spring Boot parent | Supplies managed dependency versions and build defaults. |
| mvnw.cmd | Runs the Maven Wrapper on Windows without a separate global Maven installation. Wrapper execution is still to be verified. |
| @SpringBootApplication | Enables Spring Boot configuration, auto-configuration and component scanning. |
| main() / SpringApplication.run() | Entry point that initializes Spring and starts the web application. |
| application.properties | Configuration for application name, database URL, credentials and Hibernate. |
| @Entity | Marks a persistent Java class. |
| @Id | Identifies the primary key field. |
| @GeneratedValue(strategy = GenerationType.IDENTITY) | Requests database-generated IDs; MySQL normally uses auto-increment. |
| Getters and setters | Read and assign private fields; support encapsulation and JSON property access. |
| this | Refers to the current Java object. |
| JpaRepository<Product, Long> | Provides CRUD methods for Product entities with Long IDs. |

### Configuration reference (no real password)

```properties
spring.application.name=shopease-backend
spring.datasource.url=jdbc:mysql://localhost:3306/shopease
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=update
```

This is a **recommended safer configuration**, not an exact copy of your current file. Your current local configuration uses root credentials. Set the environment variables before adopting this example, and use a dedicated database user before publishing. Do not commit real passwords. `ddl-auto=update` is for local development; use controlled migrations in production.

## 7. Database design — currently implemented

```mermaid
erDiagram
    PRODUCT {
        bigint id PK
        varchar name
        varchar description
        double price
        int stock_quantity
    }
```

| Java field | Java type | Expected database mapping |
|---|---|---|
| id | Long | id, BIGINT, primary key |
| name | String | name, VARCHAR |
| description | String | description, VARCHAR |
| price | Double | price, floating-point type |
| stockQuantity | Integer | stock_quantity, INT |

Column names were verified; exact SQL types and key attributes should be checked with `DESCRIBE product;`. For money, a future improvement is Java `BigDecimal` with MySQL `DECIMAL`, rather than floating-point Double.

```sql
USE shopease;
SHOW TABLES;
DESCRIBE product;
```

## 8. How an API will work — planned example

Suppose an admin adds headphones priced at ₹1499 with 20 units in stock. This is an illustrative design, not a working endpoint yet.

```mermaid
sequenceDiagram
    participant P as Postman / React
    participant C as ProductController
    participant S as ProductService
    participant R as ProductRepository
    participant H as Hibernate / JDBC
    participant D as MySQL
    P->>C: POST /api/products (JSON)
    C->>S: Create product
    S->>S: Validate price and stock
    S->>R: save(product)
    R->>H: Persist entity
    H->>D: INSERT product
    D-->>H: Generated ID
    H-->>R: Saved product
    R-->>S: Saved product
    S-->>C: Result
    C-->>P: HTTP 201 + JSON
```

Example request body:

```json
{
  "name": "Headphones",
  "description": "Wireless headphones",
  "price": 1499,
  "stockQuantity": 20
}
```

The database generates the ID; the client does not need to supply it. In the finished application, adding products must require admin authorization. The example endpoint is a proposed development endpoint, not yet implemented or secured.

### Planned product CRUD operations

| HTTP method | Proposed endpoint | Repository method |
|---|---|---|
| POST | /api/products | save() |
| GET | /api/products | findAll() |
| GET | /api/products/{id} | findById() |
| PUT | /api/products/{id} | findById(), save() |
| DELETE | /api/products/{id} | deleteById() |

The final admin write routes may be placed under `/api/admin/products`. The service must handle missing records, invalid data and authorization requirements appropriately.

## 9. Development tools and where they fit

| Tool | Role |
|---|---|
| JDK 25 | Provides Java compiler and runtime tools |
| JRE / JVM | Runtime libraries and virtual machine execute compiled Java bytecode |
| VS Code | Write, debug and run code with extensions |
| Maven | Resolve dependencies and build the backend |
| Git / GitHub | Track local changes and host repositories online |
| MySQL Workbench | Visually inspect and query the database |
| Postman VS Code extension | Test HTTP APIs without a frontend; ShopEase API collection created |
| Node.js / npm | Run React development tools and manage frontend packages; verified installed |

## 10. Roadmap and current status

- [x] Development environment setup
- [x] Generate Spring Boot project
- [x] Create and connect MySQL database
- [x] Create Product entity and repository
- [x] Verify Product table and five columns
- [ ] Confirm primary key and auto-increment in MySQL
- [ ] Create Product Service and Controller
- [ ] Test product CRUD APIs through Postman
- [ ] Add categories, users, authentication and authorization
- [ ] Build shopping cart and checkout with server-side prices and stock validation
- [ ] Build React frontend and admin dashboard
- [ ] Test and document the complete application
- [ ] Deployment (if time permits)

Target: 25 December 2026. This is an ambitious target, not a guarantee of completion. Prioritize core features and security over optional extras.

## 11. What is an MD file and how do I use it?

`.md` is the extension for a Markdown text file. Markdown is a lightweight markup language used to format documentation, headings, tables, lists, code and links. Mermaid is a separate text-based diagram syntax embedded in Markdown code fences.

- **Why:** Document the project in a readable, editable and version-controlled format.
- **How:** A Markdown renderer converts the text syntax into formatted content. A Mermaid-compatible renderer draws the diagrams.
- **Where:** VS Code, GitHub repositories, project documentation and supported note-taking apps.
- **Importance:** Other developers can understand the project without reading every source file.

### Open in VS Code (Windows)

1. Download this `ARCHITECTURE.md` file and move it beside `pom.xml` in the inner `shopease-backend` project folder.
2. Open that folder in VS Code and click `ARCHITECTURE.md` in Explorer.
3. Press **Ctrl+Shift+V** to open Markdown Preview, or **Ctrl+K**, release, then **V** for preview beside the editor.
4. If Mermaid diagrams appear as code rather than diagrams, open Extensions (**Ctrl+Shift+X**) and look for a reputable Mermaid-compatible Markdown preview extension. The plain-text diagram above works without Mermaid support.
5. Edit the source text and save with **Ctrl+S**. Update completed and planned items as your code changes.

### Other ways to open it

- **GitHub:** Once the file is committed and pushed to a repository, click it to see rendered Markdown. GitHub supports Mermaid diagrams in Markdown.
- **Notepad:** Opens the raw text, not a rendered preview.
- **Mermaid Live Editor:** Open https://mermaid.live and paste only the contents inside a Mermaid code block (without the backticks) to view the diagram separately.

### README.md vs ARCHITECTURE.md

`README.md` introduces the project, setup instructions and usage. `ARCHITECTURE.md` explains how components are structured and communicate. Both can be kept in the same repository.

## 12. Explain this in an interview

“ShopEase is a Java full-stack e-commerce project designed with a React presentation layer, a layered Spring Boot backend and a MySQL database. The controller will handle HTTP requests, the service will apply business rules, and Spring Data JPA repositories will access data through Hibernate and JDBC. So far, I have implemented the Product entity and repository, started the application and verified that Hibernate generated the Product table in MySQL. The service, controller and frontend are my next milestones.”

---
Update this document whenever a component is completed or the design changes. Never include passwords or other secrets in it.
