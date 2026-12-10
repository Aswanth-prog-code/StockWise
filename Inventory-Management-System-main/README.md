# STOCKWISE — Smart Inventory Valuation & Stock Management (FIFO & LIFO)

A full-stack Data Structures & Database Management application built with **HTML / CSS / JavaScript**, **Java Spring Boot**, **JDBC (PreparedStatement)**, **MySQL**, and **Maven**, demonstrating real **Java `Queue` (FIFO)** and **Java `Stack` (LIFO)** algorithms.

---

## Project Architecture

```text
stockwise/
├── backend/                     # Java 17 Spring Boot + pure JDBC + MySQL Connector/J
│   ├── pom.xml
│   └── src/main/
│       ├── resources/application.properties
│       └── java/com/stockwise/
│           ├── config/          # CORS & Global Exception Handling
│           ├── controller/      # REST Controllers for all 10 modules
│           ├── dto/             # Validation & Valuation DTOs
│           ├── model/           # Domain models (Item, PurchaseLot, StockIssue, IssueDetail)
│           ├── repository/      # Pure JDBC PreparedStatement repositories + transactions
│           └── service/         # ValuationEngineService (Queue & Stack), Services, CSV Reports
├── database/
│   ├── schema.sql               # MySQL 8+ schema with PK, FK, CHECK constraints & indexes
│   └── sample_data.sql          # Laptop 3-lot sample dataset (45 units = Rs. 16,25,000)
├── docs/
│   └── API_DOCS.md              # Complete REST API reference
├── src/                         # Responsive Navy & White Enterprise Frontend
└── .env.example                 # Environment variable template
```

---

## Local Setup & Execution Instructions

### 1. Prerequisites
- **Java JDK 17+**
- **Apache Maven 3.9+**
- **MySQL Server 8.0+**
- **Node.js 18+** (for the Vite frontend dev server)

### 2. Initialize MySQL Database
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample_data.sql
```

### 3. Configure & Run Java Spring Boot Backend
Set your MySQL credentials as environment variables (do not hardcode passwords):
```bash
export DB_HOST=localhost
export DB_PORT=3306
export DB_NAME=stockwise_db
export DB_USERNAME=root
export DB_PASSWORD=your_mysql_password
```
Start the backend from `backend/`:
```bash
cd backend
mvn spring-boot:run
```
Verify live JDBC connectivity:
```bash
curl http://localhost:8080/api/health
```

### 4. Start the Frontend
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. In **Settings**, ensure the Backend API URL points to `http://localhost:8080/api` and click **Test Connection**.

---

## Environment Note (AI Studio Sandbox)
The AI Studio container runtime provides Node.js/Vite for the frontend but does **not** include `java`, `mvn`, or `mysql` server binaries. Accordingly, the frontend makes real HTTP requests to the configured Spring Boot JDBC API and displays an explicit offline notice when the Java backend is not running rather than simulating JDBC or MySQL in JavaScript.
