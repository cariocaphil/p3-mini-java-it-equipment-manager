# EquipIT

EquipIT is a Spring Boot API and React client for managing internal IT equipment loans.

## Prerequisites

- JDK 25
- Maven 3.9+
- Node.js LTS

## Run the API

```bash
mvn spring-boot:run
```

The API is available at `http://localhost:8080` and Swagger UI at `http://localhost:8080/swagger-ui.html`.

## Run the client

```bash
cd frontend
npm install
npm run dev
```

## API

- `GET /api/equipment`
- `PUT /api/equipment/{id}/borrow`
- `PUT /api/equipment/{id}/return`

## Structure

The backend follows a **package-by-layer** layout. The React client is kept separate and communicates with the API over HTTP.

```
com.equipit
├── EquipitApplication.java      Spring Boot entry point (root package: component, entity and repository scanning start here)
├── controller/                  EquipmentController
├── service/                     EquipmentService
├── repository/                  EquipmentRepository
├── model/                       Equipment (JPA entity + domain rules)
├── dto/                         BorrowRequest
├── exception/                   EquipmentNotFoundException, EquipmentStateException, EquipmentExceptionHandler
└── config/                      ClockConfig
```

### Responsibilities

| Layer | Responsibility |
|---|---|
| `controller` | HTTP only: routes, request validation, status codes. Delegates to the service and never touches the repository. |
| `service` | Business operations and transaction boundaries (`@Transactional`). Loads entities, calls domain methods, saves. |
| `repository` | Persistence through Spring Data JPA (`JpaRepository`). |
| `model` | Entity and domain rules (`Equipment.borrow` / `giveBack`, state consistency). |
| `dto` | Request objects exchanged with the API, kept separate from the entity. |
| `exception` | Domain exceptions and their translation into HTTP responses. |
| `config` | Spring configuration (the `Clock` bean, so time can be controlled in tests). |

The `exception` package holds three kinds of classes. `EquipmentStateException` is a business-rule violation. `EquipmentNotFoundException` is a missing resource. `EquipmentExceptionHandler` translates those exceptions into HTTP `ProblemDetail` responses, so it belongs conceptually to the web layer. For a project this size they stay together rather than in an extra package. `model` depends on `exception` because the entity throws `EquipmentStateException`.

### Request flow

```mermaid
flowchart LR
    Client[React client] -->|HTTP| C[Controller]
    C -->|uses| D[DTO]
    C --> S[Service]
    S -->|calls domain rules| M[Model: Equipment]
    S --> R[Repository]
    R -->|maps| M
    R --> DB[(SQLite)]
    S -. throws .-> E[Exceptions]
    E -.-> H[EquipmentExceptionHandler]
    H -.->|HTTP error response| Client
```

### Why constructor injection

- Dependencies are explicit and mandatory: a class cannot be built half-configured.
- Dependency fields can be `final`, which prevents them from being reassigned after construction (this does not make the object itself immutable).
- Unit tests build the class directly with mocks or a fixed `Clock`, with no Spring context and no reflection.

### Why separate HTTP, business operations and persistence

- Each layer can be tested on its own (MockMvc for the controller, mocked repository for the service, plain objects for the model).
- Each can change independently: switching the database does not affect the controller, and changing an error format does not affect business rules.
- Transactions are defined in one place, the service.

### Why package-by-layer here

The project has a single feature (equipment) and is educational, so the layer packages map directly onto the concepts being learned and are quick to navigate. The trade-off is that a feature's classes are spread across packages. As the number of business features grows, package-by-feature (as in the previous layout) may become easier to navigate and should be reconsidered.

### Where a design pattern could help later

The **Strategy** pattern could become useful if different equipment categories need different borrowing policies (for example different durations or eligibility rules). It is not needed yet: there is one uniform rule, and introducing an abstraction now would be speculative complexity. It is therefore not implemented.

## Business rules

- **Borrow** (`PUT /api/equipment/{id}/borrow`): only available equipment can be borrowed. The borrower's name and the borrow date are recorded.
- **Return** (`PUT /api/equipment/{id}/return`): only borrowed equipment can be returned. The borrower is cleared and `lastReturnedAt` is set to the return date. Borrowing again does not change `lastReturnedAt`.
- Errors are returned as RFC 9457 `ProblemDetail` responses: `400` if the borrow request body fails validation, `404` if the equipment does not exist, `409` if the operation is invalid for its current state (already borrowed / not borrowed).
- Concurrent requests on the same equipment are not protected against (out of scope for now).

## Tests

```bash
mvn test
```
