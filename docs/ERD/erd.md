# Phase 2: Entity-Relationship Diagram (ERD) — Online Bookstore / Order Processing System

**Document Status:** Phase 2 Deliverable (Conceptual Entity-Relationship Modeling)  
**Primary Source of Truth:** [docs/requirements.md](../requirements.md)  
**Companion Document:** [docs/ERD/design-decisions.md](design-decisions.md)  

> **Scope Notice:** This document defines the conceptual Entity-Relationship Model (entities, attributes, keys, domains, and relationships). No SQL, physical table definitions, triggers, or stored procedures are included in Phase 2.

---

## 1. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    USER {
        int user_id PK "Surrogate primary key"
        string username UK "Unique login identifier"
        string password_hash "Salted cryptographic hash"
        enum role "Admin | Customer"
        string first_name "Required"
        string last_name "Required"
        string email UK "Unique email address"
        string phone "Required for Customer"
        string shipping_address "Required for Customer"
        timestamp created_at "Account creation time"
    }

    PUBLISHER {
        int publisher_id PK "Surrogate primary key"
        string name UK "Publisher name"
        string address "Publisher mailing address"
    }

    PUBLISHER_PHONE {
        int publisher_id PK,FK "References PUBLISHER"
        string phone_number PK "One or more phones per publisher"
    }

    AUTHOR {
        int author_id PK "Surrogate primary key"
        string name "Author full name"
    }

    BOOK {
        string isbn PK "Unique natural key"
        string title "Book title"
        int publisher_id FK "References PUBLISHER"
        int publication_year "Valid publication year"
        decimal selling_price "Strictly greater than 0"
        enum category "Science | Art | Religion | History | Geography"
        int stock_quantity "Non-negative (>= 0)"
        int minimum_stock "Replenishment threshold (>= 0)"
    }

    BOOK_AUTHOR {
        string isbn PK,FK "References BOOK"
        int author_id PK,FK "References AUTHOR"
    }

    CART {
        int cart_id PK "Surrogate primary key"
        int user_id FK,UK "References USER (Customer)"
        timestamp created_at "Cart creation time"
        timestamp updated_at "Last cart update time"
    }

    CART_ITEM {
        int cart_id PK,FK "References CART"
        string isbn PK,FK "References BOOK"
        int quantity "Positive integer (>= 1)"
    }

    CUSTOMER_ORDER {
        int order_id PK "Unique order number"
        int user_id FK "References USER (Customer)"
        timestamp order_date "Order placement timestamp"
        decimal total_price "Snapshot total order amount (> 0)"
        enum payment_status "Mock payment validation outcome"
    }

    ORDER_ITEM {
        int order_id PK,FK "References CUSTOMER_ORDER"
        string isbn PK,FK "References BOOK"
        int quantity "Positive integer (>= 1)"
        decimal unit_price "Historical selling price at checkout (> 0)"
    }

    PUBLISHER_ORDER {
        int publisher_order_id PK "Unique replenishment order ID"
        string isbn FK "References BOOK"
        int publisher_id FK "References PUBLISHER (snapshot at order time)"
        int quantity "Fixed reorder quantity (10 copies)"
        timestamp order_date "Order creation timestamp"
        enum status "Pending | Confirmed"
        timestamp confirmed_at "Nullable; set once on confirmation"
        int confirmed_by FK "Optional Admin USER (proposed enhancement)"
    }

    PUBLISHER ||--|{ PUBLISHER_PHONE : "has"
    PUBLISHER ||--o{ BOOK : "publishes"
    BOOK ||--|{ BOOK_AUTHOR : "written_by"
    AUTHOR ||--o{ BOOK_AUTHOR : "writes"
    USER ||--o| CART : "owns"
    CART ||--o{ CART_ITEM : "contains"
    BOOK ||--o{ CART_ITEM : "added_to"
    USER ||--o{ CUSTOMER_ORDER : "places"
    CUSTOMER_ORDER ||--|{ ORDER_ITEM : "includes"
    BOOK ||--o{ ORDER_ITEM : "purchased_in"
    BOOK ||--o{ PUBLISHER_ORDER : "replenished_by"
    PUBLISHER ||--o{ PUBLISHER_ORDER : "receives"
    USER |o--o{ PUBLISHER_ORDER : "confirms"
```

---

## 2. Explanation of the Diagram

The ER model consists of **11 entities** organized into four cohesive functional areas:

1. **Users & Access (`USER`):** A unified user entity stores both **Admin** and **Customer** accounts distinguished by a `role` attribute. Public signup creates `Customer` accounts only, while `Admin` accounts are provisioned administratively. Publishers are external entities with no accounts (`BR-12`) and therefore have no relationship to `USER`. Unauthenticated visitors (guests) can browse and search the catalog without a `USER` record (`DEC-08`).
2. **Book Catalog & Publishing (`PUBLISHER`, `PUBLISHER_PHONE`, `AUTHOR`, `BOOK`, `BOOK_AUTHOR`):** Each `BOOK` is uniquely identified by its `isbn`, belongs to one `PUBLISHER`, and is linked to one or more `AUTHOR` records through the `BOOK_AUTHOR` associative entity. `PUBLISHER_PHONE` normalizes each publisher's multi-valued telephone numbers into 1NF (`1..*` in any committed final database state; temporary intermediate states may occur within a transaction or edit). Inventory tracking (`stock_quantity` and `minimum_stock`) resides directly on `BOOK`. Books referenced by `ORDER_ITEM` or `PUBLISHER_ORDER`, and publishers referenced by `BOOK` or `PUBLISHER_ORDER`, are protected from deletion (`RESTRICT`).
3. **Shopping Cart & Customer Orders (`CART`, `CART_ITEM`, `CUSTOMER_ORDER`, `ORDER_ITEM`):** Each customer owns at most one active `CART`, whose `CART_ITEM` entries reference books and quantities (with prices derived live from `BOOK.selling_price` until checkout) and are cleared on explicit customer logout or checkout. Completed purchases are recorded as `CUSTOMER_ORDER` headers (validated in memory via Luhn + non-expired `MM/YY` mock checks with no real gateway, persisting only minimal `payment_status`—never full card numbers, `card_last4`, or CVV) with `ORDER_ITEM` line items that snapshot `unit_price` at checkout time to preserve historical pricing (`FR-ORD-01`, `BR-08`).
4. **Publisher Replenishment (`PUBLISHER_ORDER`):** Each automatic replenishment event creates one `PUBLISHER_ORDER` for a single `BOOK` and snapshots its current `PUBLISHER` (`publisher_id`) with the agreed fixed reorder quantity of `10` copies (`DEC-01`), tracking lifecycle state (`Pending` → `Confirmed`), confirmation timestamp (`confirmed_at`), and an optional `confirmed_by` Admin reference (proposed enhancement) to prevent duplicate stock increments (`BR-06`).

---

## 3. Entity and Attribute Definitions

### 3.1 `USER`
Represents registered system users (both Admins and Customers).

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `user_id` | Integer | PK | Yes | Yes | System-generated surrogate identifier. |
| `username` | String | UK | Yes | Yes | Non-empty login identifier. |
| `password_hash` | String | — | Yes | No | Strong salted cryptographic hash; never plaintext (`NFR-03`). |
| `role` | Enum / String | — | Yes | No | Restricted to `{'Admin', 'Customer'}`. |
| `first_name` | String | — | Yes | No | Non-empty personal name. |
| `last_name` | String | — | Yes | No | Non-empty family name. |
| `email` | String | UK | Yes | Yes | Valid email format; unique across accounts. |
| `phone` | String | — | Conditional | No | Required when `role = 'Customer'` (`FR-AUTH-01`); optional when `role = 'Admin'`. |
| `shipping_address` | String | — | Conditional | No | Required when `role = 'Customer'` (`FR-AUTH-01`); optional when `role = 'Admin'`. |
| `created_at` | Timestamp | — | Yes | No | Timestamp of account registration/provisioning. |

- **Foreign Keys:** None.

---

### 3.2 `PUBLISHER`
Represents external publishing companies that supply books. Publishers do not hold system accounts (`BR-12`). Every `PUBLISHER` must have at least one `PUBLISHER_PHONE` in any committed final database state (temporary intermediate states may occur during a transaction or edit), and deletion of a `PUBLISHER` referenced by `BOOK` or `PUBLISHER_ORDER` is prohibited (`RESTRICT`).

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `publisher_id` | Integer | PK | Yes | Yes | System-generated surrogate identifier. |
| `name` | String | UK | Yes | Yes | Non-empty publisher name (`FR-BOOK-01`). |
| `address` | String | — | Yes | No | Non-empty publisher address (`FR-BOOK-01`). |

- **Foreign Keys:** None.

---

### 3.3 `PUBLISHER_PHONE`
Stores one or more telephone numbers for each publisher (`1..*` in the committed final database state; temporary intermediate states may occur during a transaction or edit), satisfying First Normal Form (1NF) for the multi-valued "telephone numbers" requirement (`FR-BOOK-01`, `DEC-09`).

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `publisher_id` | Integer | PK, FK | Yes | Composite | References `PUBLISHER.publisher_id`. |
| `phone_number` | String | PK | Yes | Composite | Non-empty telephone number; composite PK `(publisher_id, phone_number)` prevents duplicate numbers for the same publisher. |

- **Foreign Keys:** `publisher_id` → `PUBLISHER(publisher_id)`.

---

### 3.4 `AUTHOR`
Represents individual book authors.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `author_id` | Integer | PK | Yes | Yes | System-generated surrogate identifier. |
| `name` | String | — | Yes | No | Non-empty author full name (not unique, as distinct authors may share a name). |

- **Foreign Keys:** None.

---

### 3.5 `BOOK`
Represents each book title in the bookstore catalog along with its current inventory level and minimum replenishment threshold.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `isbn` | String | PK | Yes | Yes | Natural primary key (e.g., ISBN-10 or ISBN-13 format). |
| `title` | String | — | Yes | No | Non-empty book title. |
| `publisher_id` | Integer | FK | Yes | No | References `PUBLISHER.publisher_id`; every book has one publisher (`BR-02`). |
| `publication_year` | Integer | — | Yes | No | Valid year (`> 0` and `<= current_year`). |
| `selling_price` | Decimal | — | Yes | No | Strictly positive (`> 0`) (`BR-04`). |
| `category` | Enum / String | — | Yes | No | Restricted to `{'Science', 'Art', 'Religion', 'History', 'Geography'}` (`BR-01`). |
| `stock_quantity` | Integer | — | Yes | No | Non-negative integer (`>= 0`) (`BR-03`). |
| `minimum_stock` | Integer | — | Yes | No | Non-negative integer (`>= 0`) (`BR-04`); replenishment threshold. |

- **Foreign Keys:** `publisher_id` → `PUBLISHER(publisher_id)`.

---

### 3.6 `BOOK_AUTHOR`
Associative entity resolving the many-to-many relationship between `BOOK` and `AUTHOR` (`BR-02`).

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `isbn` | String | PK, FK | Yes | Composite | References `BOOK.isbn`. |
| `author_id` | Integer | PK, FK | Yes | Composite | References `AUTHOR.author_id`. |

- **Foreign Keys:** `isbn` → `BOOK(isbn)`, `author_id` → `AUTHOR(author_id)`.
- **Uniqueness:** Composite PK `(isbn, author_id)` prevents assigning the same author twice to the same book.

---

### 3.7 `CART`
Represents a customer's active shopping cart container.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `cart_id` | Integer | PK | Yes | Yes | System-generated surrogate identifier. |
| `user_id` | Integer | FK, UK | Yes | Yes | References `USER.user_id` (must be a `Customer`); unique to enforce at most one active cart per customer. |
| `created_at` | Timestamp | — | Yes | No | Timestamp when the cart was created. |
| `updated_at` | Timestamp | — | Yes | No | Timestamp of the most recent cart modification. |

- **Foreign Keys:** `user_id` → `USER(user_id)`.

---

### 3.8 `CART_ITEM`
Associative entity storing individual books and quantities currently in a customer's shopping cart.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `cart_id` | Integer | PK, FK | Yes | Composite | References `CART.cart_id`. |
| `isbn` | String | PK, FK | Yes | Composite | References `BOOK.isbn`. |
| `quantity` | Integer | — | Yes | No | Positive integer (`>= 1`) (`BR-04`). |

- **Foreign Keys:** `cart_id` → `CART(cart_id)`, `isbn` → `BOOK(isbn)`.
- **Uniqueness:** Composite PK `(cart_id, isbn)` ensures a book appears at most once per cart (re-adding increments `quantity`).
- **Derived Attributes (Not Stored):** Unit price (`BOOK.selling_price`), line subtotal (`quantity * BOOK.selling_price`), and total cart price are computed dynamically when viewing the cart (`FR-CART-02`).

---

### 3.9 `CUSTOMER_ORDER`
Represents a completed customer purchase created atomically upon successful checkout.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `order_id` | Integer | PK | Yes | Yes | Unique customer order number (`FR-ORD-02`). |
| `user_id` | Integer | FK | Yes | No | References `USER.user_id` (the purchasing `Customer`). |
| `order_date` | Timestamp | — | Yes | No | Exact date/time the order was placed; supports date-range and rolling 3-month reports. |
| `total_price` | Decimal | — | Yes | No | Strictly positive (`> 0`); snapshotted sum of `ORDER_ITEM` (`quantity * unit_price`) at checkout; must remain consistent with its order items. |
| `payment_status` | Enum / String | — | Yes | No | Minimal mock payment validation outcome (validated in memory via Luhn algorithm + non-expired `MM/YY`; no real payment gateway). **No full card numbers, `card_last4`, or CVV are stored** (`BR-11`, `NFR-04`, `DEC-07`). |

- **Foreign Keys:** `user_id` → `USER(user_id)`.

---

### 3.10 `ORDER_ITEM`
Associative entity storing the books purchased in a `CUSTOMER_ORDER` along with their historical selling prices.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `order_id` | Integer | PK, FK | Yes | Composite | References `CUSTOMER_ORDER.order_id`. |
| `isbn` | String | PK, FK | Yes | Composite | References `BOOK.isbn`. |
| `quantity` | Integer | — | Yes | No | Positive integer (`>= 1`) (`BR-04`). |
| `unit_price` | Decimal | — | Yes | No | Strictly positive (`> 0`); **historical selling price snapshot** copied from `BOOK.selling_price` at checkout (`FR-ORD-01`, `BR-08`). |

- **Foreign Keys:** `order_id` → `CUSTOMER_ORDER(order_id)`, `isbn` → `BOOK(isbn)`.
- **Uniqueness:** Composite PK `(order_id, isbn)` ensures each book appears once per order.

---

### 3.11 `PUBLISHER_ORDER`
Represents a replenishment order placed with a publisher for a single book when stock crosses below `minimum_stock`.

| Attribute | Conceptual Type | Key | Required | Unique | Domain Restrictions & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `publisher_order_id` | Integer | PK | Yes | Yes | Unique publisher order identifier (`FR-RPT-05`). |
| `isbn` | String | FK | Yes | No | References `BOOK.isbn`; referenced books cannot be deleted. |
| `publisher_id` | Integer | FK | Yes | No | References `PUBLISHER.publisher_id`; snapshots the book's publisher at order creation time so historical orders remain accurate if `BOOK.publisher_id` later changes. |
| `quantity` | Integer | — | Yes | No | Strictly positive (`> 0`); set to the agreed fixed reorder quantity of **10 copies** (`DEC-01`) for automatic orders. |
| `order_date` | Timestamp | — | Yes | No | Timestamp when the replenishment order was created (`FR-RPT-05`). |
| `status` | Enum / String | — | Yes | No | Restricted to `{'Pending', 'Confirmed'}` (`BR-06`). |
| `confirmed_at` | Timestamp | — | No | No | `NULL` while `Pending`; populated once when an Admin confirms the order (`BR-06`). |
| `confirmed_by` | Integer | FK | No | No | **Proposed enhancement (not implemented in final schema):** Optional conceptual reference to `USER.user_id` (`role = 'Admin'`); intentionally omitted from `database/schema/schema.sql`. |

- **Foreign Keys:** `isbn` → `BOOK(isbn)`, `publisher_id` → `PUBLISHER(publisher_id)`, `confirmed_by` → `USER(user_id)` *(optional, proposed enhancement)*.

---

## 4. Relationship Analysis

| # | Relationship Name | Participating Entities | Cardinality | Participation / Optionality | Why This Relationship Is Necessary |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Publisher — Publisher Phone** (`has`) | `PUBLISHER` ↔ `PUBLISHER_PHONE` | `1 : N` | `PUBLISHER` mandatory (`1..*` phones in committed final state; temporary intermediate states allowed within a transaction/edit); `PUBLISHER_PHONE` mandatory (`1..1` publisher) | Supports storing one or more telephone numbers per publisher (`FR-BOOK-01`, `DEC-09`) without violating 1NF while ensuring no committed publisher lacks a phone number. |
| **2** | **Publisher — Book** (`publishes`) | `PUBLISHER` ↔ `BOOK` | `1 : N` | `PUBLISHER` optional (`0..*` books); `BOOK` mandatory (`1..1` publisher) | Links every book to its publisher (`BR-02`), enables book search by publisher (`FR-SRCH-01`), and identifies which publisher to reorder from (`FR-INV-01`). Deleting a `PUBLISHER` referenced by `BOOK` is prohibited (`RESTRICT`). |
| **3** | **Book — Author** (`written_by` / `writes` via `BOOK_AUTHOR`) | `BOOK` ↔ `BOOK_AUTHOR` ↔ `AUTHOR` | `M : N` (resolved as `1 : N` + `N : 1`) | `BOOK` mandatory (`1..*` authors); `AUTHOR` optional (`0..*` books); `BOOK_AUTHOR` mandatory on both sides (`1..1`) | Official requirement `BR-02` mandates that a book can have one or more authors and an author can write multiple books. Resolving M:N via `BOOK_AUTHOR` eliminates repeating groups and enables accurate search by author (`FR-SRCH-01`). |
| **4** | **User — Cart** (`owns`) | `USER` ↔ `CART` | `1 : 1` | `USER` optional (`0..1` cart — Admins have none, Customers may have 0 or 1); `CART` mandatory (`1..1` user) | Establishes strict single-customer ownership of an active shopping cart (`FR-CART-01`–`04`, `BR-10`) and isolates cart data between customers. |
| **5** | **Cart — Cart Item** (`contains`) | `CART` ↔ `CART_ITEM` | `1 : N` | `CART` optional (`0..*` items — a cart can be empty); `CART_ITEM` mandatory (`1..1` cart) | Allows a customer to hold zero, one, or multiple distinct books in their active cart, calculate cart totals (`FR-CART-02`), and clear all items cleanly on logout (`FR-CART-04`) or checkout (`FR-CHK-03`). |
| **6** | **Book — Cart Item** (`added_to`) | `BOOK` ↔ `CART_ITEM` | `1 : N` | `BOOK` optional (`0..*` cart items); `CART_ITEM` mandatory (`1..1` book) | Links each cart entry to the catalog book so current price, title, and available stock can be retrieved and validated at checkout. |
| **7** | **User — Customer Order** (`places`) | `USER` ↔ `CUSTOMER_ORDER` | `1 : N` | `USER` optional (`0..*` orders — Admins place none, new Customers may have none); `CUSTOMER_ORDER` mandatory (`1..1` user) | Associates every completed purchase with the owning customer for order history (`FR-ORD-02`), ownership enforcement (`BR-10`), and the Top 5 Customers report (`FR-RPT-02`). |
| **8** | **Customer Order — Order Item** (`includes`) | `CUSTOMER_ORDER` ↔ `ORDER_ITEM` | `1 : N` | `CUSTOMER_ORDER` mandatory (`1..*` items — empty orders cannot exist); `ORDER_ITEM` mandatory (`1..1` order) | Captures the exact books, quantities, and historical unit prices purchased in each order (`FR-ORD-01`, `FR-ORD-02`) and supports date-range sales (`FR-RPT-01`) and Top 3 Selling Books (`FR-RPT-03`) reports. |
| **9** | **Book — Order Item** (`purchased_in`) | `BOOK` ↔ `ORDER_ITEM` | `1 : N` | `BOOK` optional (`0..*` order items); `ORDER_ITEM` mandatory (`1..1` book) | Connects historical purchases back to book metadata (ISBN, title, category) needed for customer order history (`FR-ORD-02`) and category-based sales reporting (`FR-RPT-03`). Books referenced by `ORDER_ITEM` are prohibited from deletion to preserve order history. |
| **10** | **Book — Publisher Order** (`replenished_by`) | `BOOK` ↔ `PUBLISHER_ORDER` | `1 : N` | `BOOK` optional (`0..*` publisher orders); `PUBLISHER_ORDER` mandatory (`1..1` book) | Tracks every automatic replenishment order triggered for a book (`FR-INV-01`), enables stock increment on confirmation (`FR-INV-03`), and directly supports Report 4 (order count per book, `FR-RPT-04`) and Report 5 (pending orders by ISBN, `FR-RPT-05`). Books referenced by `PUBLISHER_ORDER` are prohibited from deletion to preserve replenishment history. |
| **11** | **Publisher — Publisher Order** (`receives`) | `PUBLISHER` ↔ `PUBLISHER_ORDER` | `1 : N` | `PUBLISHER` optional (`0..*` publisher orders); `PUBLISHER_ORDER` mandatory (`1..1` publisher) | Explicitly snapshots which publisher received each replenishment order at creation time, preserving historical accuracy even if a book's `BOOK.publisher_id` is later modified by an Admin (`FR-BOOK-03`). Deleting a `PUBLISHER` referenced by `PUBLISHER_ORDER` is prohibited (`RESTRICT`) to preserve historical publisher-order records. |
| **12** | **User (Admin) — Publisher Order** (`confirms`) *(Proposed Enhancement)* | `USER` ↔ `PUBLISHER_ORDER` | `1 : N` | `USER` optional (`0..*` confirmed orders — Customers confirm none, Admins may confirm 0 or more); `PUBLISHER_ORDER` optional (`0..1` confirming Admin — `NULL` while `Pending`) | **Proposed enhancement (not an official assignment requirement):** Optionally records which Admin confirmed a replenishment order for auditability without altering official confirmation behavior. |
