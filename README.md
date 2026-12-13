# Online Bookstore / Order Processing System

A full-stack Database Systems web application for managing an online bookstore, inventory replenishment, customer shopping carts, atomic order checkout, and administrative sales/inventory reporting.

---

## Architecture Overview

```text
React + Vite Frontend (port 5173)
        │  /api proxy (credentials: 'include')
        ▼
Node.js + Express + TypeScript Backend (port 4000)
        │  pg connection pool + session cookies (bcrypt)
        ▼
PostgreSQL 16 Database (port 5432, Docker: bookstore-pg)
  ├── 11 normalized tables & 10 secondary indexes
  ├── Triggers: automatic publisher replenishment & order confirmation
  └── Functions: atomic checkout_cart + search, cart, history, and 5 reports
```

### Project Structure
- `docs/` — Phase 1–3 analysis and design documents (`requirements.md`, `ERD/erd.md`, `ERD/design-decisions.md`, `Database/relational-schema.md`).
- `database/` — PostgreSQL DDL, triggers, procedures, queries, and academic seed data.
- `tests/` — Automated PostgreSQL verification suite (`db_verification.sql`).
- `backend/` — Express + TypeScript REST API (`src/config`, `src/db`, `src/middleware`, `src/controllers`, `src/routes`, `src/utils`).
- `frontend/` — React + Vite SPA (`src/api`, `src/context`, `src/components`, `src/pages`).

---

## Technologies Used

- **Database:** PostgreSQL 16 (via Docker), PL/pgSQL triggers & functions
- **Backend:** Node.js, Express 4, TypeScript, `pg`, `express-session`, `connect-pg-simple`, `bcrypt`, `dotenv`
- **Frontend:** React 19, Vite 6, React Router 7, CSS

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Docker Desktop** (for running PostgreSQL 16)

---

## 1. PostgreSQL Docker Setup & Database Initialization

Start a local PostgreSQL 16 container (replace `<your_password>` with a local development password):

```powershell
docker run -d --name bookstore-pg `
  -e POSTGRES_USER=postgres `
  -e POSTGRES_PASSWORD=<your_password> `
  -e POSTGRES_DB=order_processing_system `
  -p 5432:5432 `
  postgres:16
```

Wait until PostgreSQL is accepting connections:

```powershell
docker exec bookstore-pg pg_isready -U postgres -d order_processing_system
```

Execute the SQL scripts in **this exact order** on a fresh database:

```powershell
Get-Content database\schema\schema.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
Get-Content database\triggers\triggers.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
Get-Content database\triggers\publisher_order_confirmation.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
Get-Content database\procedures\procedures.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
Get-Content database\queries\queries.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
Get-Content database\sample_data\sample_data.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
```

*(Optional)* Run the automated PostgreSQL verification suite (executes inside a transaction and rolls back temporary mutations so seed data stays intact):

```powershell
Get-Content tests\db_verification.sql -Raw | docker exec -i bookstore-pg psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1
```

---

## 2. Backend Configuration (`.env`)

Copy `backend/.env.example` to `backend/.env` and set your local values (never commit `backend/.env`):

```env
PORT=4000
NODE_ENV=development
SESSION_SECRET=change_this_to_a_long_random_secret

PGHOST=localhost
PGPORT=5432
PGDATABASE=order_processing_system
PGUSER=postgres
PGPASSWORD=your_password_here
```

---

## 3. Running Backend and Frontend

### Install Dependencies
```powershell
npm --prefix backend install
npm --prefix frontend install
```

### Start Development Servers
In terminal 1 (Backend):
```powershell
npm --prefix backend run dev
```

In terminal 2 (Frontend):
```powershell
npm --prefix frontend run dev
```

### Build & Type-Check Commands
```powershell
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend run build
```

### Application URLs & Ports
- **Frontend (Vite):** `http://localhost:5173` (proxies `/api` → `http://localhost:4000`)
- **Backend API (Express):** `http://localhost:4000` (Health check: `GET http://localhost:4000/api/health`)
- **PostgreSQL:** `localhost:5432` (Database: `order_processing_system`)

---

## 4. Demo Accounts (Local Academic Evaluation Only)

> **Notice:** These credentials are seeded in `database/sample_data/sample_data.sql` (stored strictly as bcrypt hashes) for **local academic evaluation only**. Do not use them in production.

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin` | `Admin123!` |
| **Customer** | `alice` | `Customer123!` |

*(Other seeded customers `bob`, `carol`, `dave`, `eve`, and `frank` also use `Customer123!` for local testing.)*

---

## 5. Main Features

### Guests & Customers
- **Catalog & Search (`/` & `/books/:isbn`):** Browse and search books by ISBN, title, category (`Science`, `Art`, `Religion`, `History`, `Geography`), author, and publisher with pagination.
- **Account Management (`/register`, `/login`, `/profile`):** Public Customer registration, session-cookie login, profile updates, password changes, and automatic cart clearing on explicit logout.
- **Shopping Cart & Atomic Checkout (`/cart`, `/checkout`):** Add/update/remove/clear cart items with live pricing; checkout with in-memory mock card validation (Luhn + non-expired `MM/YY`; full card numbers and CVV are never stored) executing atomically via PostgreSQL `checkout_cart`.
- **Order History (`/orders`, `/orders/:orderId`):** View completed orders and line items with preserved historical unit prices.

### Administrators (`/admin`)
- **Dashboard Overview (`/admin`):** Total books, total inventory copies, low-stock count, pending replenishment orders, and recent publisher orders.
- **Books, Authors & Publishers (`/admin/books`, `/admin/authors`, `/admin/publishers`):** Full catalog CRUD with multi-author assignment (`>= 1` author per book) and multi-phone publisher management (`>= 1` phone per publisher).
- **Publisher Replenishment Orders (`/admin/publisher-orders`):** Automatic `Pending` orders (fixed quantity of 10 copies) created by database trigger when `OLD.stock_quantity > minimum_stock` and `NEW.stock_quantity < minimum_stock`; Admin confirmation increments stock once via database trigger.
- **Administrative Reports (`/admin/reports`):**
  1. Total books sold and total sales amount within a date range.
  2. Top 5 customers by purchase amount in the rolling last 3 months.
  3. Top 3 selling books in a selected category (all-time, copies sold DESC, ISBN ASC).
  4. Total publisher orders for a specific ISBN (`Pending` + `Confirmed`).
  5. All pending publisher orders (Order ID, ISBN, quantity, order date).
