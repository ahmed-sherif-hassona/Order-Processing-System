# Online Bookstore / Order Processing System

A full-stack Online Bookstore and Order Processing System built with **PostgreSQL 16**, **Node.js + Express + TypeScript**, **React + Vite**, and **Nginx**, fully orchestrated with **Docker Compose**.

Anyone can clone this repository and run the entire application with **one command** — no local Node.js, npm, or PostgreSQL installation required.

---

## Quick Start (One Command)

### Prerequisites
- **Git**
- **Docker Desktop** (includes Docker Compose)

### Run the Entire Application
1. Clone the repository:
   ```bash
   git clone https://github.com/ahmed-sherif-hassona/Order-Processing-System.git
   cd Order-Processing-System
   ```
2. *(Optional)* Copy `.env.example` to `.env` if you want to customize the host port, database password, or session secret. Safe local defaults are built in if you skip this step.
3. Build and start all services (PostgreSQL, automatic database initialization, Backend API, and Frontend):
   ```bash
   docker compose up --build -d
   ```
4. Open the application in your browser:
   - **Online Bookstore:** `http://localhost:8080`
   - **Backend Health Check:** `http://localhost:8080/api/health`
   - **Admin Dashboard:** `http://localhost:8080/admin`

---

## Demo Account Credentials

For **local academic evaluation only** (stored as `bcrypt` hashes in `database/sample_data/sample_data.sql`):

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin` | `Admin123!` |
| **Customer** | `alice` | `Customer123!` |

You can also register a brand-new Customer account at `http://localhost:8080/register`.

---

## Common Docker Commands

| Task | Command |
| :--- | :--- |
| **Start / rebuild full stack** | `docker compose up --build -d` |
| **Stop stack (preserves database volume)** | `docker compose down` |
| **Check service health & status** | `docker compose ps` |
| **Follow logs for all services** | `docker compose logs -f` |
| **Follow backend or db-init logs** | `docker compose logs -f backend db-init` |
| **Reset fresh development database** | `docker compose down -v && docker compose up --build -d` |

> **Automatic Database Initialization:** On first startup, the one-time `db-init` service waits for PostgreSQL to become healthy and runs `backend/src/scripts/initDb.ts` in pure UTF-8 (creating the schema, triggers, procedures, queries, 35 books with local covers and descriptions, demo accounts, and sample offers). On subsequent restarts, `db-init` runs idempotently without duplicating or wiping existing data.

---

## Architecture Overview

```text
Browser (http://localhost:8080)
        │
        ▼
frontend (Nginx 1.27 Alpine, port 8080 -> 80)
  ├── Serves React + Vite production bundle & /images/books/* covers
  └── Reverse proxies /api/* -> http://backend:4000/api/*
        │
        ▼
backend (Node.js 20 + Express + TypeScript, internal port 4000)
  └── PostgreSQL session store (connect-pg-simple) + pg connection pool
        │
        ▼
postgres (PostgreSQL 16 Bookworm, internal port 5432, volume: ops_pgdata)
  ├── Initialized automatically by one-time db-init service
  ├── 12 tables, triggers (auto-replenishment & order confirmation)
  └── Functions (atomic checkout_cart, search, cart, history, 5 reports)
```

---

## Main Features

- **Public Storefront:** General online bookstore homepage with **Best Sellers** (from real completed orders), **Today's Deals**, **Limited-Time Offers** (with live countdowns), **New Arrivals**, **Featured Books**, **Browse Categories**, full multi-criteria search & pagination, 2:3 local book covers, full book descriptions (**About This Book** / **عن الكتاب**), and bilingual English (LTR) + Arabic (RTL) support.
- **Customer Experience:** Registration, session-cookie login, **Customer Dashboard** (`/profile`) with real order statistics, **My Purchased Books**, **Recent Orders**, account/shipping/password management, shopping cart (cleared on logout), atomic checkout with mock Luhn + `MM/YY` validation, and Order History (`/orders`).
- **Admin Dashboard:** Overview metrics, Books / Authors / Publishers CRUD (including descriptions & covers), **Offers & Featured Books** management (`/admin/offers`), **Publisher Orders** confirmation (with automatic 10-copy replenishment trigger), and all **5 official administrative reports**.

---

## Database Verification Suite

Run the automated PostgreSQL constraint, trigger, checkout, and report tests against the running Compose database (executes inside a transaction and rolls back temporary mutations):

```bash
docker compose exec -T postgres psql -U postgres -d order_processing_system -v ON_ERROR_STOP=1 < tests/db_verification.sql
```

---

## Optional: Local Development Without Full Docker

If you prefer running Node.js locally (requires Node.js 18+):
1. Copy `backend/.env.example` to `backend/.env` and point `PGHOST`/`PGPORT` to your PostgreSQL instance.
2. Run `npm run install:all`, `npm run db:init`, then `npm run dev:backend` and `npm run dev:frontend` (`http://localhost:5173`).
3. Build & typecheck: `npm run typecheck` and `npm run build`.

---

## Troubleshooting

- **Port `8080` is already in use:** Create `.env` from `.env.example` and set `APP_PORT=8081`, then re-run `docker compose up --build -d`.
- **Services still starting:** Run `docker compose ps` and wait until `postgres`, `backend`, and `frontend` report `healthy` (and `db-init` reports `Exited (0)`).
- **Session cookies over HTTPS deployment:** Set `COOKIE_SECURE=true` and a strong random `SESSION_SECRET` in `.env` when deploying behind HTTPS.
- **Inspecting initialization issues:** Run `docker compose logs db-init` to view the exact SQL initialization steps.
