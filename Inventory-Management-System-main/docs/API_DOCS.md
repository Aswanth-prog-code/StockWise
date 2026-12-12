# Stockwise REST API Documentation

Base URL (local Spring Boot): `http://localhost:8080/api`

The backend reads `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` from its runtime
environment. `DB_URL` is a JDBC URL in the form
`jdbc:mysql://<host>:<port>/<database>`. On startup, the backend executes
`backend/src/main/resources/schema.sql`, which creates missing tables without
dropping existing tables or records.

---

## 1. Health & JDBC Verification

### `GET /api/health`
Tests live JDBC `Connection.isValid(2)` against MySQL and returns database metadata.

Response (`200 OK`):
```json
{
  "service": "Stockwise Spring Boot JDBC Backend",
  "timestamp": "2026-12-09T12:00:00Z",
  "status": "UP",
  "databaseProduct": "MySQL",
  "databaseVersion": "8.0.x",
  "jdbcDriver": "MySQL Connector/J"
}
```

---

## 2. Dashboard

### `GET /api/dashboard`
Returns aggregated KPIs, item stock distribution, FIFO vs LIFO item valuations, recent purchase lots, recent stock issues, and low-stock alerts directly from MySQL.

---

## 3. Item Management

- `GET /api/items?search=&category=ALL` — List items with aggregated `availableStock`.
- `GET /api/items/categories` — Distinct item categories.
- `GET /api/items/{id}` — Single item details.
- `POST /api/items` — Create item (`itemName`, `category`, `description`, `unit`, `reorderLevel`).
- `PUT /api/items/{id}` — Update item.
- `DELETE /api/items/{id}` — Delete item (blocked by FK if purchase lots exist).

---

## 4. Purchase Lot Management

- `GET /api/lots?itemId=&search=` — List purchase lots ordered by `purchase_date ASC, lot_id ASC`.
- `POST /api/lots` — Record a purchase lot (`itemId`, `purchaseDate`, `purchasedQuantity`, `unitPurchasePrice`). Automatically computes `totalPurchaseCost = purchasedQuantity * unitPurchasePrice` and initializes `remainingQuantity = purchasedQuantity`.

Purchase lots are append-only transaction records; the API does not provide
update or delete operations.

---

## 5. Stock Issue Management

- `GET /api/issues?itemId=` — List stock issues with nested `issue_details`.
- `POST /api/issues` — Executes an atomic JDBC transaction (`FOR UPDATE` row locking):
  - Body: `{ "itemId": 1, "issueDate": "2026-04-05", "issueQuantity": 18, "issueMethod": "FIFO" }`
  - Uses `java.util.Queue` for `FIFO` or `java.util.Stack` for `LIFO`.
  - Prevents negative inventory and duplicate deductions.

Stock issues are append-only transaction records; the API does not provide
update or delete operations.

---

## 6. FIFO & LIFO Valuation (Independent Simulation)

- `GET /api/valuation/fifo?itemId=1&quantity=18&useRemaining=false` — Evaluates FIFO using `java.util.Queue`.
- `GET /api/valuation/lifo?itemId=1&quantity=18&useRemaining=false` — Evaluates LIFO using `java.util.Stack`.
- `GET /api/valuation/comparison?itemId=1&quantity=18` — Independent side-by-side FIFO vs LIFO comparison on the original purchase snapshot without altering inventory.

---

## 7. Transaction History & Reports

- `GET /api/transactions?search=&type=ALL&method=ALL&sort=DESC` — Unified purchase & issue ledger.
- `GET /api/reports/{type}/csv` — CSV download where `{type}` is `inventory`, `purchases`, `issues`, `fifo`, or `lifo`.
