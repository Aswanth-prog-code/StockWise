# StockWise Inventory Management System

StockWise is a React + Vite frontend backed by a Java 17 / Spring Boot 3.4.3
REST API, JDBC, and MySQL. Stock issues are recorded transactionally and
allocated FIFO (Queue) or LIFO (Stack).

## Prerequisites

- Java 17 and Maven 3.9 or newer
- MySQL 8.0 or newer
- Node.js 20.19+ or 22.12+ and npm (required by the installed Vite 8 release)

## Local development

### 1. Create a local database

The schema scripts do not drop tables or delete existing data. Create the
development database once, then apply the schema:

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS stockwise_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root -p stockwise_db < database/schema.sql
```

Optional: `database/sample_data.sql` seeds the Laptop demo only when the
`items` table is empty. It is safe to rerun and never truncates or updates
existing records. Do not use sample data as a production migration.

To load the optional sample into a new, empty development database:

```powershell
mysql -u root -p stockwise_db < database/sample_data.sql
```

### 2. Run the backend

From PowerShell:

```powershell
Set-Location backend
$env:DB_URL = "jdbc:mysql://localhost:3306/stockwise_db"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-local-MySQL-password"
$env:ALLOWED_ORIGINS = "http://localhost:3000,http://localhost:5173"
mvn spring-boot:run
```

Spring Boot does not automatically load the repository's `.env` file. Set
backend variables in the process environment (as above) or in your IDE's run
configuration.

The backend runs schema initialization on startup using
`backend/src/main/resources/schema.sql`. It creates missing tables with
`CREATE TABLE IF NOT EXISTS`; it does not drop tables or existing rows. The
database named in `DB_URL` must already exist, and the database user needs
permission to create tables and indexes.

Check the API and its JDBC connection:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

### 3. Run the frontend

In a second terminal at the repository root, copy `.env.example` to `.env` if
you want to adjust local values, then run:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`. The frontend reads `VITE_API_BASE_URL` when Vite
starts. Database credentials are backend-only; never add them to `VITE_*`
variables. The local API URL fallback is enabled only during development.

## Deploy to Railway, Render, and Vercel

### 1. Prepare Railway MySQL

Create or select a Railway MySQL service and database. Use the database
hostname, port, database name, username, and password shown by Railway; do not
assume the username is `root`.

Render is outside Railway's private network. Enable Railway's public TCP
proxy/network access and use its public proxy hostname and port, not a
Railway-only private hostname. The backend JDBC URL has this form:

```text
jdbc:mysql://<public-tcp-host>:<public-tcp-port>/<database-name>
```

Keep the username and password in their separate environment variables; do
not put credentials in the JDBC URL or frontend configuration.

### 2. Deploy the backend to Render

1. Create a Render **Web Service** from this GitHub repository.
2. Select **Docker** as the runtime and set the service's **Root Directory**
   to `backend` (the Dockerfile copies `pom.xml` and `src` relative to that
   directory).
3. Add these environment variables in Render, using the corresponding
   Railway values:
   - `DB_URL`: JDBC URL using the Railway public TCP proxy.
   - `DB_USERNAME`: Railway's configured MySQL username.
   - `DB_PASSWORD`: Railway's MySQL password.
   - `ALLOWED_ORIGINS`: the exact Vercel production origin, for example
     `https://your-project.vercel.app`. Add any custom domain or preview
     origins that need browser access, comma-separated.
4. Deploy. Render supplies `PORT`; the Docker command passes it to Spring
   Boot. The application initializes missing tables on startup.

The Railway database user must be allowed to create the StockWise tables on
first startup. Existing records are preserved by the schema initializer.

### 3. Deploy the frontend to Vercel

1. Import the same GitHub repository into Vercel.
2. Use the repository root as the project root and Vite as the framework.
   Build command: `npm run build`. Output directory: `dist`.
3. Set `VITE_API_BASE_URL` to the deployed Render service URL followed by
   `/api`, for example `https://your-service.onrender.com/api`.
4. Redeploy after changing this variable. Vite embeds it at build time.
5. Ensure the exact Vercel site origin is included in Render's
   `ALLOWED_ORIGINS`.

The browser only receives `VITE_API_BASE_URL`; it must never receive
`DB_PASSWORD` or any other database credential.

### 4. Verify the deployment

Open `https://<render-service>.onrender.com/api/health`. A healthy response
should report `"status": "UP"` and MySQL metadata. Then open the Vercel site,
check **Settings → API Config**, and test the connection. This repository
cannot verify your Railway, Render, or Vercel environment values or deployment
status.

## Security and configuration notes

- `.env` files are ignored by Git; `.env.example` contains local placeholders
  only. Keep real values in Render's environment settings.
- A database password was present in tracked source before this configuration
  fix. Rotate that Railway password if it may have been pushed or exposed;
  changing the current source does not remove a value from Git history.
- The REST API currently has no authentication or authorization. CORS is a
  browser policy, not an access-control boundary; do not expose sensitive
  inventory data until authentication is added.
- `DB_URL` must be a full MySQL JDBC URL. The old split `DB_HOST`, `DB_PORT`,
  and `DB_NAME` variables are not read by Spring Boot.
- Purchase lots and stock issues are transaction records: the API supports
  listing and creating them, not editing or deleting them. This avoids
  silently invalidating recorded inventory allocations.
