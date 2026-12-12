# Phase 3: Relational Schema Design — Online Bookstore / Order Processing System

**Document Status:** Phase 3 Deliverable (PostgreSQL Logical / Relational Schema Specification)  
**Target RDBMS:** PostgreSQL  
**Source Documents:**  
- [docs/requirements.md](../requirements.md)  
- [docs/ERD/erd.md](../ERD/erd.md)  
- [docs/ERD/design-decisions.md](../ERD/design-decisions.md)  

> **Scope Notice:** This document specifies the complete relational schema for PostgreSQL at the design level (tables, columns, PostgreSQL data types, keys, constraints, defaults, and referential actions). No executable SQL, DDL scripts, database tables, triggers, or stored procedures are created in Phase 3.

---

## 1. Overview and ERD-to-Table Mapping

All **11 conceptual entities** and **12 relationships** from [docs/ERD/erd.md](../ERD/erd.md) map cleanly to **11 normalized PostgreSQL tables** using lowercase `snake_case` plural table names. Plural naming avoids reserved-keyword conflicts in PostgreSQL (notably `USER`, which is a reserved SQL keyword).

| # | ERD Entity | Relational Table Name | Primary Key | Role in Schema |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `USER` | `users` | `user_id` | Unified Admin and Customer accounts |
| 2 | `PUBLISHER` | `publishers` | `publisher_id` | External book publishers (no system accounts) |
| 3 | `PUBLISHER_PHONE` | `publisher_phones` | `(publisher_id, phone_number)` | Multi-valued publisher telephone numbers (1NF) |
| 4 | `AUTHOR` | `authors` | `author_id` | Book authors |
| 5 | `BOOK` | `books` | `isbn` | Book catalog, pricing, stock, and threshold |
| 6 | `BOOK_AUTHOR` | `book_authors` | `(isbn, author_id)` | M:N bridge between `books` and `authors` |
| 7 | `CART` | `carts` | `cart_id` | Active shopping cart header (1:1 per Customer) |
| 8 | `CART_ITEM` | `cart_items` | `(cart_id, isbn)` | Active cart line items (live pricing from `books`) |
| 9 | `CUSTOMER_ORDER` | `customer_orders` | `order_id` | Completed customer order header |
| 10 | `ORDER_ITEM` | `order_items` | `(order_id, isbn)` | Completed order line items with historical `unit_price` |
| 11 | `PUBLISHER_ORDER` | `publisher_orders` | `publisher_order_id` | Single-book replenishment orders with historical `publisher_id` |

---

## 2. Detailed Table Specifications

### 2.1 `users` (ERD: `USER`)
Stores both **Admin** and **Customer** accounts. Public signup creates `Customer` accounts only; `Admin` accounts are provisioned administratively (`DEC-08`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `user_id` | `INTEGER` (identity) | PK | Yes | Yes (PK) | Auto-generated | Surrogate key (`> 0`) |
| `username` | `VARCHAR(50)` | — | Yes | Yes | None | Trimmed length `> 0` |
| `password_hash` | `TEXT` | — | Yes | No | None | Length `> 0`; salted hash only, never plaintext (`NFR-03`) |
| `role` | `VARCHAR(20)` | — | Yes | No | `'Customer'` | Must be `'Admin'` or `'Customer'` |
| `first_name` | `VARCHAR(100)` | — | Yes | No | None | Trimmed length `> 0` |
| `last_name` | `VARCHAR(100)` | — | Yes | No | None | Trimmed length `> 0` |
| `email` | `VARCHAR(255)` | — | Yes | Yes | None | Trimmed length `> 0`; valid email format |
| `phone` | `VARCHAR(30)` | — | No (Conditional) | No | `NULL` | If not `NULL`, trimmed length `> 0` |
| `shipping_address` | `TEXT` | — | No (Conditional) | No | `NULL` | If not `NULL`, trimmed length `> 0` |
| `created_at` | `TIMESTAMPTZ` | — | Yes | No | Current timestamp | Account creation timestamp |

- **Primary Key:** `(user_id)`
- **Foreign Keys:** None
- **UNIQUE Constraints:** `(username)`, `(email)`
- **Table-Level CHECK Constraints:**
  - **Customer-only required attributes:** When `role = 'Customer'`, both `phone` and `shipping_address` must be non-null and non-empty (`FR-AUTH-01`). When `role = 'Admin'`, `phone` and `shipping_address` may be `NULL`.

---

### 2.2 `publishers` (ERD: `PUBLISHER`)
Stores external publishing companies. Publishers do not hold system accounts (`BR-12`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `publisher_id` | `INTEGER` (identity) | PK | Yes | Yes (PK) | Auto-generated | Surrogate key (`> 0`) |
| `name` | `VARCHAR(200)` | — | Yes | Yes | None | Trimmed length `> 0` |
| `address` | `TEXT` | — | Yes | No | None | Trimmed length `> 0` |

- **Primary Key:** `(publisher_id)`
- **Foreign Keys:** None
- **UNIQUE Constraints:** `(name)`
- **Table-Level CHECK Constraints:** None beyond column checks.
- **Referential Deletion Note:** Deleting a `publishers` row is blocked (`RESTRICT`) whenever referenced by `books` or `publisher_orders` (`DEC-11`). Every committed `publishers` row must have at least one `publisher_phones` row (`DEC-09`; see [Section 5](#5-rules-beyond-ordinary-table-constraints)).

---

### 2.3 `publisher_phones` (ERD: `PUBLISHER_PHONE`)
Normalizes multi-valued publisher telephone numbers into 1NF (`FR-BOOK-01`, `DEC-09`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `publisher_id` | `INTEGER` | PK, FK | Yes | Composite (PK) | None | References `publishers(publisher_id)` |
| `phone_number` | `VARCHAR(30)` | PK | Yes | Composite (PK) | None | Trimmed length `> 0` |

- **Primary Key:** Composite `(publisher_id, phone_number)`
- **Foreign Keys:** `publisher_id` → `publishers(publisher_id)` (`ON DELETE CASCADE`, `ON UPDATE RESTRICT`). *(Note: `CASCADE` applies only if an unreferenced publisher is deleted; publishers referenced by `books` or `publisher_orders` are blocked by `RESTRICT`.)*
- **UNIQUE Constraints:** Covered by composite PK `(publisher_id, phone_number)` (prevents duplicate numbers for the same publisher).
- **Table-Level CHECK Constraints:** None beyond column checks.

---

### 2.4 `authors` (ERD: `AUTHOR`)
Stores individual book authors.

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `author_id` | `INTEGER` (identity) | PK | Yes | Yes (PK) | Auto-generated | Surrogate key (`> 0`) |
| `name` | `VARCHAR(200)` | — | Yes | No | None | Trimmed length `> 0` (not unique; distinct authors may share a name) |

- **Primary Key:** `(author_id)`
- **Foreign Keys:** None
- **UNIQUE Constraints:** None
- **Table-Level CHECK Constraints:** None beyond column checks.

---

### 2.5 `books` (ERD: `BOOK`)
Stores catalog metadata, current selling price, inventory level, and replenishment threshold.

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `isbn` | `VARCHAR(20)` | PK | Yes | Yes (PK) | None | Trimmed length `> 0` (ISBN-10 / ISBN-13 natural key) |
| `title` | `VARCHAR(255)` | — | Yes | No | None | Trimmed length `> 0` |
| `publisher_id` | `INTEGER` | FK | Yes | No | None | References `publishers(publisher_id)` |
| `publication_year` | `SMALLINT` | — | Yes | No | None | `publication_year > 0` *(dynamic upper bound `<= current_year` noted in Section 5)* |
| `selling_price` | `NUMERIC(10, 2)` | — | Yes | No | None | `selling_price > 0` (`BR-04`) |
| `category` | `VARCHAR(20)` | — | Yes | No | None | Must be in `('Science', 'Art', 'Religion', 'History', 'Geography')` (`BR-01`) |
| `stock_quantity` | `INTEGER` | — | Yes | No | `0` | `stock_quantity >= 0` (`BR-03`) |
| `minimum_stock` | `INTEGER` | — | Yes | No | `0` | `minimum_stock >= 0` (`BR-04`) |

- **Primary Key:** `(isbn)`
- **Foreign Keys:** `publisher_id` → `publishers(publisher_id)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) (`DEC-11`).
- **UNIQUE Constraints:** Covered by PK `(isbn)`.
- **Table-Level CHECK Constraints:** All domain rules enforced via column `CHECK` constraints above.
- **Referential Deletion Note:** Deleting a `books` row is blocked (`RESTRICT`) whenever referenced by `order_items` or `publisher_orders` (`DEC-11`).

---

### 2.6 `book_authors` (ERD: `BOOK_AUTHOR`)
Associative table resolving the many-to-many relationship between `books` and `authors` (`BR-02`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `isbn` | `VARCHAR(20)` | PK, FK | Yes | Composite (PK) | None | References `books(isbn)` |
| `author_id` | `INTEGER` | PK, FK | Yes | Composite (PK) | None | References `authors(author_id)` |

- **Primary Key:** Composite `(isbn, author_id)`
- **Foreign Keys:**
  - `isbn` → `books(isbn)` (`ON DELETE CASCADE`, `ON UPDATE RESTRICT`). *(Only reachable for unreferenced books; books with historical orders are blocked by `RESTRICT` on `order_items` / `publisher_orders`.)*
  - `author_id` → `authors(author_id)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) — prevents silently deleting an author linked to an existing book.
- **UNIQUE Constraints:** Covered by composite PK `(isbn, author_id)`.
- **Table-Level CHECK Constraints:** None.

---

### 2.7 `carts` (ERD: `CART`)
Represents each customer's active shopping cart container (1:1 active cart per customer).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `cart_id` | `INTEGER` (identity) | PK | Yes | Yes (PK) | Auto-generated | Surrogate key (`> 0`) |
| `user_id` | `INTEGER` | FK | Yes | Yes | None | References `users(user_id)` (enforces at most one active cart per user) |
| `created_at` | `TIMESTAMPTZ` | — | Yes | No | Current timestamp | Cart creation time |
| `updated_at` | `TIMESTAMPTZ` | — | Yes | No | Current timestamp | Last modification time (`updated_at >= created_at`) |

- **Primary Key:** `(cart_id)`
- **Foreign Keys:** `user_id` → `users(user_id)` (`ON DELETE CASCADE`, `ON UPDATE RESTRICT`).
- **UNIQUE Constraints:** `(user_id)`
- **Table-Level CHECK Constraints:** `updated_at >= created_at`.
- **Cross-Table Role Note:** Restricting `user_id` strictly to `users.role = 'Customer'` is enforced beyond standard table checks (see [Section 5](#5-rules-beyond-ordinary-table-constraints)).

---

### 2.8 `cart_items` (ERD: `CART_ITEM`)
Stores books and quantities currently in a customer's active shopping cart. Unit prices and totals are derived live from `books.selling_price` (`FR-CART-02`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `cart_id` | `INTEGER` | PK, FK | Yes | Composite (PK) | None | References `carts(cart_id)` |
| `isbn` | `VARCHAR(20)` | PK, FK | Yes | Composite (PK) | None | References `books(isbn)` |
| `quantity` | `INTEGER` | — | Yes | No | None | `quantity >= 1` (`BR-04`) |

- **Primary Key:** Composite `(cart_id, isbn)`
- **Foreign Keys:**
  - `cart_id` → `carts(cart_id)` (`ON DELETE CASCADE`, `ON UPDATE RESTRICT`)
  - `isbn` → `books(isbn)` (`ON DELETE CASCADE`, `ON UPDATE RESTRICT`) *(ephemeral cart item removed if an unreferenced book is deleted)*
- **UNIQUE Constraints:** Covered by composite PK `(cart_id, isbn)` (prevents duplicate book rows in the same cart).
- **Table-Level CHECK Constraints:** None beyond column checks.

---

### 2.9 `customer_orders` (ERD: `CUSTOMER_ORDER`)
Records completed customer purchases created atomically at checkout.

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `order_id` | `INTEGER` (identity) | PK | Yes | Yes (PK) | Auto-generated | Unique customer order number (`FR-ORD-02`) |
| `user_id` | `INTEGER` | FK | Yes | No | None | References `users(user_id)` (purchasing `Customer`) |
| `order_date` | `TIMESTAMPTZ` | — | Yes | No | Current timestamp | Order placement timestamp |
| `total_price` | `NUMERIC(12, 2)` | — | Yes | No | None | `total_price > 0`; immutable snapshot matching sum of `order_items` |
| `payment_status` | `VARCHAR(20)` | — | Yes | No | `'Validated'` | Must be `'Validated'` (failed mock checkouts roll back and create no row) |

- **Primary Key:** `(order_id)`
- **Foreign Keys:** `user_id` → `users(user_id)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) — preserves historical orders and sales reports.
- **UNIQUE Constraints:** Covered by PK `(order_id)`.
- **Table-Level CHECK Constraints:** None beyond column checks.
- **Payment Data Minimization (`DEC-07`, `BR-11`):** No full credit card number, `card_last4`, or CVV column exists in this table or any other table. Only `payment_status` is persisted after in-memory Luhn + `MM/YY` mock validation.

---

### 2.10 `order_items` (ERD: `ORDER_ITEM`)
Stores individual books purchased in a `customer_orders` record, preserving the historical selling price at checkout (`FR-ORD-01`, `BR-08`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `order_id` | `INTEGER` | PK, FK | Yes | Composite (PK) | None | References `customer_orders(order_id)` |
| `isbn` | `VARCHAR(20)` | PK, FK | Yes | Composite (PK) | None | References `books(isbn)` |
| `quantity` | `INTEGER` | — | Yes | No | None | `quantity >= 1` (`BR-04`) |
| `unit_price` | `NUMERIC(10, 2)` | — | Yes | No | None | `unit_price > 0`; historical snapshot copied from `books.selling_price` at checkout |

- **Primary Key:** Composite `(order_id, isbn)`
- **Foreign Keys:**
  - `order_id` → `customer_orders(order_id)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) — completed orders are immutable.
  - `isbn` → `books(isbn)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) — prevents deleting any book with historical sales (`DEC-11`).
- **UNIQUE Constraints:** Covered by composite PK `(order_id, isbn)`.
- **Table-Level CHECK Constraints:** None beyond column checks.

---

### 2.11 `publisher_orders` (ERD: `PUBLISHER_ORDER`)
Stores single-book replenishment orders sent to publishers, snapshotting `publisher_id` at order creation time and using the agreed fixed reorder quantity of **10 copies** (`DEC-01`).

| Column | PostgreSQL Type | PK / FK | NOT NULL | UNIQUE | Default | CHECK / Domain Rule |
| :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| `publisher_order_id` | `INTEGER` (identity) | PK | Yes | Yes (PK) | Auto-generated | Unique replenishment order ID (`FR-RPT-05`) |
| `isbn` | `VARCHAR(20)` | FK | Yes | No | None | References `books(isbn)` |
| `publisher_id` | `INTEGER` | FK | Yes | No | None | References `publishers(publisher_id)` (historical publisher snapshot) |
| `quantity` | `INTEGER` | — | Yes | No | `10` | `quantity > 0` (fixed at `10` copies for automatic replenishment per `DEC-01`) |
| `order_date` | `TIMESTAMPTZ` | — | Yes | No | Current timestamp | Replenishment order creation timestamp (`FR-RPT-05`) |
| `status` | `VARCHAR(20)` | — | Yes | No | `'Pending'` | Must be `'Pending'` or `'Confirmed'` (`BR-06`) |
| `confirmed_at` | `TIMESTAMPTZ` | — | No | No | `NULL` | Must be `NULL` when `'Pending'`; non-null and `>= order_date` when `'Confirmed'` |
| `confirmed_by` | `INTEGER` | FK | No | No | `NULL` | **Proposed enhancement (`DEC-12`, not official):** Optional Admin `users(user_id)` who confirmed the order; must be `NULL` when `'Pending'` |

- **Primary Key:** `(publisher_order_id)`
- **Foreign Keys:**
  - `isbn` → `books(isbn)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) — preserves replenishment history (`DEC-11`).
  - `publisher_id` → `publishers(publisher_id)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) — preserves historical publisher-order records (`DEC-11`).
  - `confirmed_by` → `users(user_id)` (`ON DELETE RESTRICT`, `ON UPDATE RESTRICT`) *(optional, proposed enhancement `DEC-12`)*.
- **UNIQUE Constraints:** Covered by PK `(publisher_order_id)`.
- **Table-Level CHECK Constraints:**
  - **Confirmation state consistency:**
    - If `status = 'Pending'`, then `confirmed_at IS NULL` AND `confirmed_by IS NULL`.
    - If `status = 'Confirmed'`, then `confirmed_at IS NOT NULL` AND `confirmed_at >= order_date`.

---

## 3. Referential Integrity and Deletion Behavior Summary

| Child Table | Foreign Key Column | Parent Table & Column | ON DELETE | ON UPDATE | Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `publisher_phones` | `publisher_id` | `publishers(publisher_id)` | `CASCADE` | `RESTRICT` | Phone numbers belong exclusively to their publisher; deleting an unreferenced publisher cleans up its phones. |
| `books` | `publisher_id` | `publishers(publisher_id)` | `RESTRICT` | `RESTRICT` | Prevents deleting a publisher with books in the catalog (`DEC-11`). |
| `book_authors` | `isbn` | `books(isbn)` | `CASCADE` | `RESTRICT` | Cleans up authorship links if an unreferenced book is deleted. |
| `book_authors` | `author_id` | `authors(author_id)` | `RESTRICT` | `RESTRICT` | Prevents deleting an author still linked to existing books (`BR-02`). |
| `carts` | `user_id` | `users(user_id)` | `CASCADE` | `RESTRICT` | Cart is an ephemeral container owned by the user. |
| `cart_items` | `cart_id` | `carts(cart_id)` | `CASCADE` | `RESTRICT` | Removing a cart removes its ephemeral items. |
| `cart_items` | `isbn` | `books(isbn)` | `CASCADE` | `RESTRICT` | Removes an unreferenced deleted book from active carts. |
| `customer_orders` | `user_id` | `users(user_id)` | `RESTRICT` | `RESTRICT` | Preserves customer order history and sales reports (`FR-RPT-01`, `FR-RPT-02`). |
| `order_items` | `order_id` | `customer_orders(order_id)` | `RESTRICT` | `RESTRICT` | Completed orders and line items are immutable historical records. |
| `order_items` | `isbn` | `books(isbn)` | `RESTRICT` | `RESTRICT` | Prevents deleting any book referenced by historical customer orders (`DEC-11`). |
| `publisher_orders` | `isbn` | `books(isbn)` | `RESTRICT` | `RESTRICT` | Prevents deleting any book referenced by historical replenishment orders (`DEC-11`). |
| `publisher_orders` | `publisher_id` | `publishers(publisher_id)` | `RESTRICT` | `RESTRICT` | Prevents deleting any publisher referenced by historical replenishment orders (`DEC-11`). |
| `publisher_orders` | `confirmed_by` | `users(user_id)` | `RESTRICT` | `RESTRICT` | *(Proposed enhancement `DEC-12`)* Preserves confirmation audit reference if populated. |

---

## 4. Normalization and Intentional Redundancy

### 4.1 Normalization Verification (1NF → 2NF → 3NF / BCNF)
- **1NF:** Every column holds atomic values. Multi-valued attributes (`publisher_phones`, `book_authors`, `cart_items`, `order_items`) are separated into dedicated tables.
- **2NF:** All non-key columns in composite-key tables (`cart_items.quantity`, `order_items.quantity`, `order_items.unit_price`) depend functionally on the full composite primary key.
- **3NF / BCNF:** Every non-key column in every table depends strictly on its primary key, with no unintended transitive dependencies. `cart_items` intentionally omits prices so live pricing is always read from `books.selling_price`.

### 4.2 Intentional Historical Snapshots (Justified Redundancy)
Three deliberate point-in-time snapshots are retained to guarantee historical accuracy rather than creating update anomalies:
1. **`order_items.unit_price`:** Snapshots `books.selling_price` at checkout so future price edits never retroactively alter customer receipts or sales reports (`FR-ORD-01`, `BR-08`).
2. **`customer_orders.total_price`:** Snapshots the exact sum of `order_items.quantity * order_items.unit_price` at checkout for fast order-history display and Report 2 (`FR-RPT-02`) aggregation; kept immutable after commit.
3. **`publisher_orders.publisher_id`:** Snapshots `books.publisher_id` when a replenishment order is created so that if an Admin later reassigns a book's publisher (`FR-BOOK-03`), historical replenishment orders remain accurately attributed to the publisher that received them.

---

## 5. Rules Beyond Ordinary Table Constraints

The following approved rules cannot be enforced solely by static `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, or single-row `CHECK` constraints and must be enforced via **PostgreSQL triggers, transactions, or application-layer logic** in later phases:

| # | Rule | Requirement / Decision | Planned Enforcement Mechanism (Later Phases) |
| :-: | :--- | :--- | :--- |
| **1** | **Minimum 1 author per book (`1..*`)** | `BR-02` | Atomic multi-table insert transaction and/or deferred constraint trigger on `books` / `book_authors`. |
| **2** | **Minimum 1 phone per publisher (`1..*`) in committed final state** | `BR-02`, `DEC-09` | Deferred constraint trigger / transactional validation allowing temporary intermediate states during edits but rejecting any commit leaving a `publishers` row with zero `publisher_phones` rows. |
| **3** | **Minimum 1 item per completed customer order (`1..*`)** | `FR-CHK-03` | Atomic checkout transaction verifying non-empty cart before inserting `customer_orders` and `order_items`. |
| **4** | **Strict stock threshold-crossing auto-replenishment** | `FR-INV-01`, `DEC-01`, `DEC-02`, `DEC-03` | `AFTER UPDATE` trigger on `books` firing only when `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock`, inserting a `Pending` `publisher_orders` row with `quantity = 10` and `publisher_id = NEW.publisher_id`. Never fires on `INSERT`, equality, or drops while already at/below threshold. |
| **5** | **Single-confirmation guard & stock increment** | `FR-INV-03`, `FR-INV-04`, `BR-06` | Transactional confirmation procedure/trigger with row locking: allows `Pending → Confirmed` transition once, rejects already-`Confirmed` orders, and increments `books.stock_quantity` by `publisher_orders.quantity`. |
| **6** | **Cross-table user role enforcement** | `FR-AUTH-05`, `BR-10`, `DEC-08`, `DEC-12` | Triggers and/or application RBAC ensuring `carts.user_id` and `customer_orders.user_id` reference `role = 'Customer'`, `publisher_orders.confirmed_by` references `role = 'Admin'`, and public signup assigns `role = 'Customer'` only. |
| **7** | **`customer_orders.total_price` consistency & immutability** | `FR-CHK-04`, `BR-08` | Computed atomically from `order_items` inside the checkout transaction; completed `customer_orders` and `order_items` rows are never updated after checkout. |
| **8** | **Atomic checkout & concurrency control** | `FR-CHK-03`, `FR-CHK-04`, `NFR-02` | Single ACID transaction with row-level locking on `books` during stock verification/deduction to prevent overselling. |
| **9** | **Cart clearing on explicit customer logout** | `FR-CART-04`, `BR-09`, `DEC-10` | Logout service deletes all `cart_items` rows for the customer's `cart_id`. |
| **10** | **In-memory mock credit card validation** | `FR-CHK-02`, `BR-11`, `DEC-07` | Checkout service validates card number via Luhn algorithm and `MM/YY` non-expired date in memory (no real gateway; never stores PAN, `card_last4`, or CVV). |
| **11** | **Dynamic upper bound on `books.publication_year`** | Section 8.1 (`requirements.md`) | `publication_year <= current_year` enforced via trigger or application validation, as PostgreSQL `CHECK` constraints require immutable expressions and cannot safely reference `CURRENT_DATE`. |

---

## 6. Conceptual Indexing Recommendations (For Phase 4)

To support multi-criteria search (`FR-SRCH-01`) and all five administrative reports (`FR-RPT-01`–`05`) efficiently (`NFR-05`), Phase 4 physical implementation should add secondary indexes on:
- `books(title)`, `books(category)`, `books(publisher_id)`
- `authors(name)`
- `book_authors(author_id)` (supports author → book lookups alongside PK `(isbn, author_id)`)
- `customer_orders(user_id, order_date)` and `customer_orders(order_date)` (supports Reports 1 & 2 and customer order history)
- `order_items(isbn)` (supports Report 3 joins from `books` → `order_items`)
- `publisher_orders(isbn)` (supports Report 4) and `publisher_orders(status, order_date)` (supports Report 5)

---

## 7. Contradictions and Unresolved Design Issues

- **Contradictions Found Across Phase 1 & Phase 2 Documents:** **None.** All requirements, agreed decisions (`DEC-01`–`DEC-11`), entities, and relationships are consistent across `docs/requirements.md`, `docs/ERD/erd.md`, and `docs/ERD/design-decisions.md`.
- **Minor Physical Implementation Choices to Confirm in Phase 4 (Non-Blocking):**
  1. **Domain implementation style:** Whether to implement small fixed domains (`users.role`, `books.category`, `publisher_orders.status`, `customer_orders.payment_status`) using `VARCHAR` + `CHECK` constraints (as specified above for portability and easy evolution) or native PostgreSQL `ENUM` types.
  2. **ISBN format validation strictness:** Whether `books.isbn` should enforce a strict normalized 10- or 13-digit pattern (with or without hyphens) or accept any trimmed non-empty string up to 20 characters.
  3. **Optional `publisher_orders.confirmed_by` (`DEC-12`):** Remains explicitly a **proposed enhancement** (not an official assignment requirement); confirm whether to include it when writing the Phase 4 physical schema.
