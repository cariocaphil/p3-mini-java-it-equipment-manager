# EquipIT

EquipIT is a Spring Boot API and React client for managing internal IT equipment loans.

## Prerequisites

- JDK 25
- Maven 3.9+
- Node.js LTS

## Build and run

Install the frontend dependencies once:

```bash
cd frontend && npm install
```

### Option A: development (two terminals)

```bash
mvn spring-boot:run          # terminal 1: API on http://localhost:8080
cd frontend && npm run dev   # terminal 2: UI on http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:8080`, so the UI uses relative `/api/...` URLs.

### Option B: single server (UI served by Spring Boot)

```bash
cd frontend && npm run build && cd ..   # outputs to src/main/resources/static
mvn spring-boot:run                     # UI and API on http://localhost:8080
```

To produce a self-contained JAR that includes the UI:

```bash
cd frontend && npm run build && cd ..
mvn clean package
java -jar target/equipit-api-0.0.1-SNAPSHOT.jar
```

`src/main/resources/static` is reserved for generated frontend assets. It is emptied on every frontend build and is gitignored, so do not put hand-written files there.

- Frontend: `http://localhost:8080/` (or `http://localhost:5173` in option A)
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

## Demonstration data

Demo data is **off by default** (`equipit.demo-data.enabled=false`), so your normal database `data/equipit.db` is never modified. To run with demo data, enable it on the command line and point to a separate demo database:

```bash
mvn spring-boot:run -Dspring-boot.run.arguments="--equipit.demo-data.enabled=true --spring.datasource.url=jdbc:sqlite:./data/equipit-demo.db"

# or, with the packaged JAR
java -jar target/equipit-api-0.0.1-SNAPSHOT.jar \
  --equipit.demo-data.enabled=true \
  --spring.datasource.url=jdbc:sqlite:./data/equipit-demo.db
```

At startup `DemoDataInitializer` adds 6 items (4 available and 2 borrowed), **only if the database is empty**. Restarting never duplicates or overwrites data. To reset the demo, stop the application and delete `data/equipit-demo.db` only. Database files (`data/`, `*.db`) are gitignored.

## Frontend

A small React + TypeScript client (Vite, no extra UI or HTTP library):

- **Equipment table:** status, borrower and borrow date, with loading, empty and error (retry) states.
- **Borrow form:** opens from an available item. Fields are required and cannot be blank. Backend validation errors are shown next to the fields.
- **Return confirmation:** shown for borrowed items; the request is sent only after the user confirms. Escape cancels.
- While a borrow or return request is pending, the action buttons are disabled, which prevents duplicate submissions.
- After each successful operation the list is reloaded from the API. After a `404` or `409` it is reloaded as well, because the displayed state was stale.
- **French/English switch:** the choice is remembered in the browser (`LangContext` + nested keys in `i18n.ts`).

### Frontend structure

```
frontend/src
├── api.ts          HTTP calls and ApiError: the frontend's service layer
├── types.ts        Equipment, Borrower and field-error types matching the API JSON
├── LangContext.tsx UI language (remembered in the browser) and translate helper
├── hooks/          State and workflows: useEquipment (list), useEquipmentActions (select, borrow, return)
├── components/     Rendering only: AppHeader, StatusBanner, EquipmentTable/EquipmentRow,
│                   BorrowForm/BorrowFields, ReturnConfirm
├── i18n.ts         French/English messages (nested keys)
├── format.ts       Date formatting
├── main.tsx        Mounts the app inside LangProvider
└── App.tsx         Composes the hooks and components
```

This mirrors the backend's separation: HTTP access lives in `api.ts`, state and workflows in hooks, and rendering in components. Language comes from `LangContext`; other data and callbacks are passed as props.

## REST API

The API intentionally exposes only three endpoints (no full CRUD).

| Method | Path | Purpose | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/equipment` | List all equipment | `200` | – |
| `PUT` | `/api/equipment/{id}/borrow` | Borrow available equipment | `200` | `400`, `404`, `409` |
| `PUT` | `/api/equipment/{id}/return` | Return borrowed equipment | `200` | `404`, `409` |

Roles:
- The **controller** handles HTTP only: routes, path variables, request body and status codes.
- The **`BorrowRequest` DTO** validates incoming data with Bean Validation (`@NotBlank` on `firstName` and `lastName`). An invalid request is rejected with `400` before it reaches the service.
- The **service** and the **`Equipment` model** enforce the business rules: `404` when the equipment does not exist, `409` when it is already borrowed or not borrowed.

### Swagger UI and OpenAPI

With the application running:

- Swagger UI: `http://localhost:8080/swagger-ui/index.html`. The configured `springdoc.swagger-ui.path`, `/swagger-ui.html`, redirects there.
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

To try the API in Swagger UI:
1. Open the **Equipment** group.
2. Expand an endpoint.
3. Click **Try it out**, fill in `id` (and the JSON body for borrow), then click **Execute**.

### Examples (cURL)

```bash
# List equipment
curl http://localhost:8080/api/equipment

# Borrow equipment 1
curl -X PUT http://localhost:8080/api/equipment/1/borrow \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Ada","lastName":"Lovelace"}'

# Return equipment 1
curl -X PUT http://localhost:8080/api/equipment/1/return
```

Invalid borrow request (whitespace-only first name), which returns `400 Bad Request`:

```bash
curl -i -X PUT http://localhost:8080/api/equipment/1/borrow \
  -H "Content-Type: application/json" \
  -d '{"firstName":"  ","lastName":"Lovelace"}'
```

```json
{"detail":"Request validation failed","instance":"/api/equipment/1/borrow","status":400,"title":"Bad Request","errors":[{"field":"firstName","message":"must not be blank"}]}
```

A missing or malformed JSON body also returns `400`, but with Spring Boot's default error body rather than a `ProblemDetail`.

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
└── config/                      ClockConfig, DemoDataInitializer (opt-in demo data)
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
| `config` | Spring configuration (the `Clock` bean, so time can be controlled in tests) and the opt-in demo-data initializer. |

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
mvn test                                      # backend: unit, controller and integration tests
cd frontend && npm test && npm run typecheck  # frontend: Vitest + TypeScript
```

- `EquipmentApiIntegrationTest` exercises the controller, service, repository and SQLite layers together. It checks the HTTP status and the persisted state, and that rejected operations change nothing.
- Each Spring Boot test uses its own temporary SQLite database, so it never touches `data/equipit.db` and does not depend on demo data.
- The frontend tests cover the API client: 200 responses, `400` field errors, `404`, `409`, non-JSON errors and network failures. They also check that the French and English translations have the same keys, and test the helpers of `useEquipmentActions` that map API errors to HTTP statuses and rejected form fields.

## Live demonstration

1. Build the UI and start the app with demo data (see *Build and run*, option B, and *Demonstration data*).
2. Open Swagger UI at `http://localhost:8080/swagger-ui/index.html`.
3. Run `GET /api/equipment` → `200` with 6 items.
4. Open `http://localhost:8080/` in the browser.
5. Check that the table shows the same items, including the 2 borrowed ones and their borrowers.
6. Click **Emprunter** on an available item, enter a first and last name, then confirm.
7. Check that the item is now *Emprunté* and shows the borrower and today's date.
8. Click **Rendre** on that item, then confirm the return in the panel (or press Escape to cancel).
9. Check that it is *Disponible* again.
10. Click **English** and check that all labels switch, then switch back.
11. Invalid requests:
    - Submit the form with a blank name, which is refused in the browser.
    - In Swagger UI, send a blank `firstName` (`400`), borrow an already borrowed item (`409`) and use `id` 999 (`404`).
12. Reload the page and check that the table shows the persisted state.

## Deviations from the original OpenClassrooms brief

- **Successful borrow and return return `200 OK` with the updated equipment**, instead of `204 No Content`. This is the contract established in PR #3, and the client uses the returned state.
- **State conflicts return `409 Conflict`**, instead of `400 Bad Request`: borrowing an item that is already borrowed, or returning an item that is not borrowed. `400` is reserved for invalid input.
- **The React app is served by Spring Boot as static resources** (`src/main/resources/static`, built by Vite) instead of through Thymeleaf templates. The project has no Thymeleaf dependency.
- The supplied frontend was only a placeholder, so a minimal UI was written in the existing Vite/React app.
