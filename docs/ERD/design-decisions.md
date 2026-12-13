# Phase 2: ER Design Decisions & Validation — Online Bookstore / Order Processing System

**Document Status:** Phase 2 Deliverable (Design Justification & Validation)  
**Primary Source of Truth:** [docs/requirements.md](../requirements.md)  
**Companion Diagram:** [docs/ERD/erd.md](erd.md)  

> **Scope Notice:** This document evaluates conceptual ER design alternatives, justifies chosen modeling decisions, validates requirements coverage, and notes constraints that require enforcement beyond a static ER diagram. No SQL, tables, triggers, procedures, or application code are defined here.

---

## 1. Alignment with Requirements and Agreed Project Decisions

All seven Phase 1 agreed project decisions were verified against [docs/requirements.md](../requirements.md) (no inconsistencies found), and seven additional Phase 2 ER design decisions have been finalized during ERD review. Throughout this document, **official assignment requirements** remain strictly separated from **agreed project decisions** and **proposed enhancements**.

### 1.1 Phase 1 Agreed Project Decisions (Preserved)

| Agreed Project Decision | Reference in `requirements.md` | Impact on ER Model |
| :--- | :--- | :--- |
| Fixed publisher reorder quantity = **10 copies** | `DEC-01`, `FR-INV-02`, `BR-05` | `PUBLISHER_ORDER.quantity` is set to `10` for automatic replenishment orders. |
| Auto-replenishment only when `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock` | `DEC-02`, `FR-INV-01`, `BR-05` | `BOOK` holds both `stock_quantity` and `minimum_stock` together so updates can evaluate old vs. new stock atomically. |
| No automatic replenishment on initial book insert below threshold | `DEC-03`, `FR-INV-01`, `BR-05` | Behavioral rule enforced at update time (not a structural ERD entity change). |
| Top 3 selling books: all-time, ranked by copies sold | `DEC-04`, `FR-RPT-03` | Supported by joining `ORDER_ITEM` (`quantity`) with `BOOK` (`category`, `isbn`, `title`). |
| Top 5 customers: rolling 3-month window, ranked by purchase amount | `DEC-05`, `FR-RPT-02` | Supported by `CUSTOMER_ORDER` (`user_id`, `order_date`, `total_price`) joined with `USER`. |
| Publisher order count includes both `Pending` and `Confirmed` orders | `DEC-06`, `FR-RPT-04` | Supported by counting all `PUBLISHER_ORDER` records per `isbn` regardless of `status`. |
| Guests can search and browse books without authentication | `DEC-08`, `FR-SRCH-01`, `BR-10` | `BOOK`, `AUTHOR`, `BOOK_AUTHOR`, and `PUBLISHER` have no dependency on `USER`; only `CART` and `CUSTOMER_ORDER` require a `USER` foreign key. |

### 1.2 Phase 2 Agreed ER Decisions

| Decision | Category | Resolution |
| :--- | :--- | :--- |
| **Payment Validation & Data Minimization** (`DEC-07`) | Agreed Project Decision | Validate card numbers using the **Luhn algorithm** and expiry dates in **`MM/YY`** format (rejecting expired cards). Mock validation only—no real payment gateway. Do **not** store full card numbers, `card_last4`, or CVV; persist only `CUSTOMER_ORDER.payment_status`. |
| **Publisher Telephone Numbers** (`DEC-09`) | Agreed Project Decision | Keep `PUBLISHER_PHONE` as a separate 1:N (`1..*`) entity. Every `PUBLISHER` must have at least one phone number in any committed final database state (temporary intermediate states may occur during a transaction or edit). |
| **Cart Clearing Scope** (`DEC-10`) | Agreed Project Decision | Clear cart items on **explicit customer logout** per `FR-CART-04`. Do not introduce session-expiration cart clearing as a mandatory requirement. |
| **Report 3 Tie-Breaking** (`DEC-04`) | Agreed Project Decision | Rank by **total copies sold descending**, then **ISBN ascending** for deterministic results when books have equal sales. |
| **Admin Account Provisioning** (`DEC-08`) | Agreed Project Decision | Admin accounts are provisioned administratively; public signup creates `Customer` accounts only. |
| **Publisher Order Confirmation Audit** (`DEC-12`) | **Proposed Enhancement** *(not an official requirement)* | Add optional `PUBLISHER_ORDER.confirmed_by` (FK → `USER.user_id`, Admin role) to record which Admin confirmed a replenishment order. |
| **Historical Book & Publisher Preservation** (`DEC-11`) | Agreed Project Decision | Use `RESTRICT` referential behavior to prevent deletion of any `BOOK` referenced by `ORDER_ITEM` or `PUBLISHER_ORDER`, and prevent deletion of any `PUBLISHER` referenced by `BOOK` or `PUBLISHER_ORDER`. |

---

## 2. Evaluation of Key Design Alternatives

### 2.1 Admin and Customer Modeling: Unified `USER` Entity vs. Separate Entities

- **Option A — Unified `USER` entity with `role` (`'Admin' | 'Customer'`) (Chosen):**
  - *Pros:* Single source of truth for authentication (`username`, `password_hash`, `email`), prevents username/email collisions between Admins and Customers, simplifies login (`FR-AUTH-02`) and session RBAC (`FR-AUTH-05`), and keeps the schema compact for a 2-role academic system.
  - *Cons:* Customer-specific fields (`phone`, `shipping_address`) are optional/nullable for Admins, and database-level role checks are needed to ensure only `Customer` users own `CART` or `CUSTOMER_ORDER` records.
- **Option B — Separate `ADMIN` and `CUSTOMER` entities:**
  - *Pros:* No nullable customer-only fields on Admins; foreign keys from `CART` and `CUSTOMER_ORDER` point exclusively to `CUSTOMER`.
  - *Cons:* Login must query two separate entities; enforcing global username/email uniqueness across both tables becomes harder; duplicates credential and identity attributes (`username`, `password_hash`, `first_name`, `last_name`, `email`).
- **Option C — Supertype `USER` with Subtypes `ADMIN` and `CUSTOMER`:**
  - *Pros:* Eliminates nulls while keeping unified credentials.
  - *Cons:* Adds two extra entities/joins for minimal attribute divergence (`ADMIN` has no unique attributes of its own in the assignment).
- **Recommendation:** **Option A (Unified `USER` with `role`)**. Both roles share authentication and core identity fields, and `ADMIN` has no distinct domain attributes that warrant a separate subtype entity.
  - *Conditional Attribute Validation:* Customer-only attributes (`phone` and `shipping_address`) must be **required when `role = 'Customer'`** (satisfying `FR-AUTH-01`) and **optional/nullable when `role = 'Admin'`**. Public registration creates `Customer` accounts only, while `Admin` accounts are provisioned administratively.

---

### 2.2 `PUBLISHER_ORDER`: Single Book per Order vs. `PUBLISHER_ORDER` + `PUBLISHER_ORDER_ITEM`

- **Option A — Single-book `PUBLISHER_ORDER` referencing one `BOOK` (Chosen):**
  - *Pros:* Directly matches the domain mechanics: automatic replenishment is triggered per individual book (`FR-INV-01`, `DEC-02`) for a fixed quantity of 10 copies (`DEC-01`). Report 5 (`FR-RPT-05`) explicitly specifies `(order ID, ISBN, quantity, date)` as a flat 1-to-1 record, and Report 4 (`FR-RPT-04`) counts how many times a book was ordered from its publisher directly on `PUBLISHER_ORDER`. Confirmation (`FR-INV-03`) atomically updates one status and increments one book's stock.
  - *Cons:* Cannot bundle multiple different books into a single multi-line publisher purchase order (which is not required by the assignment).
- **Option B — `PUBLISHER_ORDER` header + `PUBLISHER_ORDER_ITEM` line items:**
  - *Pros:* Supports multi-book manual purchase orders in an enterprise ERP.
  - *Cons:* Unnecessary complexity and extra join for every replenishment trigger, confirmation, and Report 4/5 query; does not match the assignment's per-book automatic replenishment model.
- **Recommendation:** **Option A (Single-book `PUBLISHER_ORDER`)**. It is simpler, 3NF-clean, and maps directly to all replenishment requirements and reports.

---

### 2.3 Book `category`: Restricted Attribute vs. Separate `CATEGORY` Entity

- **Option A — Restricted `category` attribute on `BOOK` (Chosen):**
  - *Pros:* Official rule `BR-01` explicitly fixes the allowed categories to exactly five static values (`Science`, `Art`, `Religion`, `History`, `Geography`). There are no requirements to add, edit, delete, or store extra metadata (such as descriptions) for categories. Keeping `category` as a domain-restricted attribute on `BOOK` eliminates an unnecessary join on every book search (`FR-SRCH-01`) and on Report 3 (`FR-RPT-03`).
  - *Cons:* Adding a sixth category in the future requires modifying the domain restriction rather than inserting a row.
- **Option B — Separate `CATEGORY` lookup entity (`category_id`, `name`):**
  - *Pros:* Allows dynamic category management without schema changes.
  - *Cons:* Over-engineers a fixed 5-value assignment domain and adds an unnecessary join to search and reporting queries.
- **Recommendation:** **Option A (Restricted attribute on `BOOK`)**. It directly reflects `BR-01` without inventing unrequested category management features.

---

### 2.4 Preserving Historical Selling Prices in Completed Orders

- **Option A — Snapshot `unit_price` on `ORDER_ITEM` at checkout (Chosen):**
  - *Pros:* Directly satisfies `FR-ORD-01` and `BR-08`. When a customer checks out, `BOOK.selling_price` is copied into `ORDER_ITEM.unit_price` and the order sum is stored in `CUSTOMER_ORDER.total_price`. Subsequent Admin price edits to `BOOK.selling_price` never corrupt past order history (`FR-ORD-02`) or historical revenue reports (`FR-RPT-01`, `FR-RPT-02`).
  - *Cons:* Requires ensuring `unit_price` is written immutably during the checkout transaction.
- **Option B — Reference `BOOK.selling_price` dynamically from `ORDER_ITEM`:**
  - *Pros:* Zero price duplication.
  - *Cons:* **Unacceptable**—violates `FR-ORD-01` and `BR-08` because changing a book's price retroactively alters past customer receipts and historical sales reports.
- **Option C — Full `BOOK_PRICE_HISTORY` temporal table with effective date ranges:**
  - *Pros:* Tracks every historical price even for books never sold.
  - *Cons:* Significant query complexity for reporting and order history with no assignment requirement to audit unpurchased price changes.
- **Recommendation:** **Option A (`ORDER_ITEM.unit_price` snapshot)**. Standard, reliable, and directly aligned with the requirements.
  - *Order Total Consistency:* `CUSTOMER_ORDER.total_price` is computed atomically during checkout as the exact sum of `quantity * unit_price` across all associated `ORDER_ITEM` rows and remains immutable once the order is committed. Neither `ORDER_ITEM` rows nor `CUSTOMER_ORDER.total_price` are modified after checkout, ensuring persistent agreement between header totals and line-item sums.

---

### 2.5 Cart Ownership and Customer Order Ownership

- **Cart Ownership (`USER` 1 : 0..1 `CART` 1 : 0..* `CART_ITEM` — Chosen):**
  - *Alternative Considered:* Linking `CART_ITEM` directly to `USER` (`(user_id, isbn, quantity)`) without a `CART` header entity.
  - *Trade-off & Justification:* Including a `CART` entity with a unique `user_id` foreign key explicitly models the 1:1 active-cart ownership per customer, stores cart-level lifecycle timestamps (`created_at`, `updated_at`), cleanly separates cart container ownership from line-item contents, and simplifies clearing a customer's cart on logout (`FR-CART-04`) or checkout (`FR-CHK-03`). Prices are **not** stored in `CART_ITEM` so that viewing the cart (`FR-CART-02`) always reflects current catalog pricing.
- **Customer Order Ownership (`USER` 1 : 0..* `CUSTOMER_ORDER` 1 : 1..* `ORDER_ITEM` — Chosen):**
  - Each `CUSTOMER_ORDER` belongs to exactly one `USER` (`user_id`), and each `CUSTOMER_ORDER` contains one or more `ORDER_ITEM` records. This enforces strict customer ownership (`BR-10`), supports order history (`FR-ORD-02`), and cleanly aggregates customer spend for Report 2 (`FR-RPT-02`).

---

### 2.6 Inventory and Replenishment Association with Books

- **Option A — Keep `stock_quantity` and `minimum_stock` directly on `BOOK`, with `PUBLISHER_ORDER` referencing `BOOK` (Chosen):**
  - *Pros:* In a single-warehouse bookstore, `stock_quantity` and `minimum_stock` have a strict 1:1 relationship with `BOOK` (`isbn`). Keeping them on `BOOK` avoids an unnecessary 1:1 join on every catalog view, search, checkout stock lock, and replenishment threshold check (`OLD.stock_quantity > minimum_stock AND NEW.stock_quantity < minimum_stock`).
  - *Cons:* Would need refactoring only if the bookstore later expanded to multiple physical warehouses (out of scope).
- **Option B — Separate `INVENTORY` entity (`isbn` PK/FK, `stock_quantity`, `minimum_stock`):**
  - *Pros:* Separates catalog metadata from stock operations.
  - *Cons:* Pure 1:1 split with no multi-warehouse requirement; adds an extra join and lock coordination overhead during atomic checkout without functional benefit.
- **Recommendation:** **Option A (Attributes on `BOOK` + `PUBLISHER_ORDER` child entity)**. Clean, normalized, and optimal for atomic stock updates and threshold checks.

---

### 2.7 Additional Entity, Relationship, and Referential Behavior Justifications

- **Adding `PUBLISHER_PHONE` (1NF Normalization — Agreed Decision):** The assignment specifies that publishers have "telephone numbers" (plural, `FR-BOOK-01`). Storing multiple phone numbers in a single delimited column violates 1NF, and fixed columns (`phone1`, `phone2`) impose arbitrary limits. Keeping `PUBLISHER_PHONE(publisher_id, phone_number)` as a separate 1:N entity cleanly satisfies 1NF and 3NF.
- **Relationship Between `BOOK.publisher_id` and `PUBLISHER_ORDER.publisher_id` (Historical Publisher Accuracy):** Every `BOOK` currently references one `PUBLISHER` via `BOOK.publisher_id`, and an Admin is permitted to modify a book's publisher (`FR-BOOK-03`). When an automatic replenishment order is created, `PUBLISHER_ORDER.publisher_id` copies (snapshots) the book's `BOOK.publisher_id` at that moment. Even if an Admin later reassigns `BOOK.publisher_id` to a different publisher, all previously created `PUBLISHER_ORDER` records continue to accurately reflect the exact publisher to whom those orders were sent—mirroring the same historical snapshot principle used for `ORDER_ITEM.unit_price`.
- **Optional `PUBLISHER_ORDER.confirmed_by` (Proposed Enhancement — Not an Official Requirement):** Adding an optional `confirmed_by` foreign key referencing `USER(user_id)` (restricted to `role = 'Admin'`, `NULL` while `Pending`) supports clean auditability of which Admin confirmed a replenishment order. Because it is nullable and does not alter official confirmation rules, it integrates cleanly while remaining explicitly labeled as a proposed enhancement.
- **Historical Book & Publisher Preservation (`DEC-11` — Agreed Decision):** Deleting a `BOOK` referenced by `ORDER_ITEM` or `PUBLISHER_ORDER` would break customer order history (`FR-ORD-02`) and sales/replenishment reports (`FR-RPT-01`–`05`). Likewise, deleting a `PUBLISHER` referenced by `BOOK` or `PUBLISHER_ORDER` would break catalog integrity and historical publisher-order records. Therefore, conceptual `RESTRICT` referential behavior applies to `ORDER_ITEM.isbn`, `PUBLISHER_ORDER.isbn`, `BOOK.publisher_id`, and `PUBLISHER_ORDER.publisher_id` (while `CART_ITEM` references only ephemeral active carts).
- **Mock Card Validation & Payment Data Minimization (`DEC-07` — Agreed Decision):** Checkout validates card numbers using the **Luhn algorithm** and expiry dates in **`MM/YY`** format (rejecting expired cards) in memory as mock validation only (no real payment gateway). `CUSTOMER_ORDER` persists only `payment_status`; full credit card numbers, `card_last4`, and CVV are never stored (`BR-11`, `NFR-04`).

---

## 3. Validation and Requirements Coverage

### 3.1 Functional Requirements Coverage Matrix

| Requirement Area | Requirement IDs | Supporting Entities & Relationships | Coverage Status |
| :--- | :--- | :--- | :--- |
| **Customer Registration & Login** | `FR-AUTH-01`, `FR-AUTH-02` | `USER` (`username`, `password_hash`, `role`, `first_name`, `last_name`, `email`, `phone`, `shipping_address`) | Fully supported |
| **Edit Personal Info & Password** | `FR-AUTH-03` | `USER` (customer updates own record by `user_id`) | Fully supported |
| **Logout & Cart Clearing** | `FR-AUTH-04`, `FR-CART-04` | `USER` → `CART` → `CART_ITEM` (delete `CART_ITEM` rows for user's `cart_id` on logout) | Fully supported |
| **Role & Ownership Enforcement** | `FR-AUTH-05`, `BR-10` | `USER.role`, `CART.user_id`, `CUSTOMER_ORDER.user_id` | Supported structurally; enforced in app/DB security layer |
| **Add / Modify Books & Stock** | `FR-BOOK-01`–`04` | `BOOK`, `AUTHOR`, `BOOK_AUTHOR`, `PUBLISHER`, `PUBLISHER_PHONE` | Fully supported |
| **Automatic Replenishment & Confirmation** | `FR-INV-01`–`04` | `BOOK` (`stock_quantity`, `minimum_stock`), `PUBLISHER`, `PUBLISHER_ORDER` (`quantity`, `status`, `order_date`, `confirmed_at`) | Structurally supported; trigger/guard logic in Phase 3+ |
| **Book Search (5 Criteria + Guest Access)** | `FR-SRCH-01`, `FR-SRCH-02`, `DEC-08` | `BOOK` (`isbn`, `title`, `category`), `BOOK_AUTHOR` + `AUTHOR` (`name`), `PUBLISHER` (`name`); no `USER` dependency | Fully supported |
| **Shopping Cart Management** | `FR-CART-01`–`03` | `CART`, `CART_ITEM`, `BOOK` (`selling_price` for live item & total prices) | Fully supported |
| **Atomic Checkout & Mock Payment** | `FR-CHK-01`–`04`, `BR-11` | `CART`, `CART_ITEM`, `BOOK`, `CUSTOMER_ORDER`, `ORDER_ITEM`, `PUBLISHER_ORDER` (no full PAN/CVV attributes) | Structurally supported; transaction & validation in Phase 3+ |
| **Order History & Historical Prices** | `FR-ORD-01`, `FR-ORD-02` | `CUSTOMER_ORDER` (`order_id`, `order_date`, `total_price`), `ORDER_ITEM` (`isbn`, `quantity`, `unit_price`), `BOOK` (`title`) | Fully supported |

---

### 3.2 Administrative Reports Verification (All 5 Reports)

| Report | Requirement ID | Entities & Attributes Used | Conceptual Logic Verified |
| :--- | :--- | :--- | :--- |
| **1. Sales Summary by Date Range** | `FR-RPT-01` | `CUSTOMER_ORDER` (`order_id`, `order_date`), `ORDER_ITEM` (`quantity`, `unit_price`) | Filter `CUSTOMER_ORDER.order_date` within `[start_date, end_date]`; sum `ORDER_ITEM.quantity` (total books sold) and sum `ORDER_ITEM.quantity * ORDER_ITEM.unit_price` (total sales amount). |
| **2. Top 5 Customers (Last 3 Months)** | `FR-RPT-02`, `DEC-05` | `USER` (`user_id`, `username`, `first_name`, `last_name`), `CUSTOMER_ORDER` (`user_id`, `order_date`, `total_price`) | Filter `CUSTOMER_ORDER.order_date` within rolling 3-month window ending at execution date; group by customer; sum `total_price`; order descending; take top 5. |
| **3. Top 3 Selling Books in a Category** | `FR-RPT-03`, `DEC-04` | `BOOK` (`isbn`, `title`, `category`), `ORDER_ITEM` (`isbn`, `quantity`) | Filter `BOOK.category = selected_category`; join all-time `ORDER_ITEM`; group by `BOOK.isbn`; sum `ORDER_ITEM.quantity` (total copies sold); order by total copies sold descending, then `BOOK.isbn` ascending for deterministic tie-breaking; take top 3. |
| **4. Publisher Order Count for a Book** | `FR-RPT-04`, `DEC-06` | `PUBLISHER_ORDER` (`publisher_order_id`, `isbn`) | Filter `PUBLISHER_ORDER.isbn = target_isbn`; count all matching records (both `Pending` and `Confirmed`). |
| **5. Pending Publisher Orders** | `FR-RPT-05` | `PUBLISHER_ORDER` (`publisher_order_id`, `isbn`, `quantity`, `order_date`, `status`) | Filter `PUBLISHER_ORDER.status = 'Pending'`; return `publisher_order_id`, `isbn`, `quantity`, and `order_date`. |

---

### 3.3 Normalization and Redundancy Check

- **1NF:** All attributes are atomic. Multi-valued relationships (book authors, publisher telephone numbers, cart items, order items) are decomposed into dedicated entities (`BOOK_AUTHOR`, `PUBLISHER_PHONE`, `CART_ITEM`, `ORDER_ITEM`).
- **2NF:** Every composite-key entity (`BOOK_AUTHOR`, `PUBLISHER_PHONE`, `CART_ITEM`, `ORDER_ITEM`) has non-key attributes that depend on the entire composite primary key (`CART_ITEM.quantity` depends on `(cart_id, isbn)`; `ORDER_ITEM.quantity` and `ORDER_ITEM.unit_price` depend on `(order_id, isbn)`).
- **3NF / BCNF:** Non-key attributes depend only on their entity's primary key. Three intentional historical snapshots are retained and justified:
  1. `ORDER_ITEM.unit_price` — required for historical price immutability (`BR-08`).
  2. `CUSTOMER_ORDER.total_price` — snapshotted order total for fast order history and Report 2 aggregation (must remain consistent with the sum of its `ORDER_ITEM` rows at checkout).
  3. `PUBLISHER_ORDER.publisher_id` — preserves the publisher to whom the order was sent even if `BOOK.publisher_id` is later edited (`FR-BOOK-03`).

---

### 3.4 Requirements That Cannot Be Fully Enforced by the Static ERD Alone

The following rules are structurally supported by the ER model but **cannot be guaranteed by ordinary foreign keys alone** and therefore require database constraints, triggers, transactions, or application-layer logic in later phases:

#### Minimum Participation Rules (Not Enforceable by Ordinary Foreign Keys Alone)
1. **Every `BOOK` must have at least one `AUTHOR` (`BR-02`):** A foreign key on `BOOK_AUTHOR.isbn` guarantees every author link points to a valid book, but cannot prevent inserting a `BOOK` with zero `BOOK_AUTHOR` rows. Enforcing `1..*` participation requires atomic multi-entity creation or deferred constraint validation.
2. **Every `PUBLISHER` must have at least one `PUBLISHER_PHONE` (`BR-02`, `DEC-09`):** Every publisher must have at least one phone number (`1..*`) in any committed final database state. While temporary intermediate states may occur within a transaction or edit, an ordinary foreign key on `PUBLISHER_PHONE.publisher_id` cannot prevent a committed `PUBLISHER` from having zero phone rows; this requires transactional/deferred validation on publisher creation and phone edits/deletions.
3. **Every completed `CUSTOMER_ORDER` must have at least one `ORDER_ITEM` (`FR-CHK-03`):** A foreign key on `ORDER_ITEM.order_id` cannot prevent inserting an empty `CUSTOMER_ORDER` header; checkout must enforce non-empty carts and atomic order+item creation.

#### Behavioral, Consistency, and Security Rules (Enforced in Phase 3+)
4. **Strict Threshold-Crossing Trigger (`DEC-02`, `DEC-03`):** Evaluating `OLD.stock_quantity > minimum_stock AND NEW.stock_quantity < minimum_stock` on stock updates only (never on initial book insert, equality, or repeated drops below threshold) with a fixed reorder quantity of **10 copies** (`DEC-01`) requires database trigger/transactional logic.
5. **Single-Confirmation Guard & Optional Audit (`FR-INV-04`, `BR-06`):** Preventing a `Confirmed` `PUBLISHER_ORDER` from being confirmed twice and ensuring `confirmed_by` (proposed enhancement) references an `Admin` user requires state-transition checks and row locking.
6. **Header-to-Line-Item Total Consistency (`CUSTOMER_ORDER.total_price`):** Ensuring `CUSTOMER_ORDER.total_price` always equals the sum of `ORDER_ITEM.quantity * ORDER_ITEM.unit_price` requires atomic checkout computation and immutability of completed orders.
7. **Atomic Checkout & Concurrency Control (`FR-CHK-04`, `NFR-02`):** Ensuring all-or-nothing stock verification, deduction, order creation, and cart clearing under concurrent requests requires PostgreSQL transactions and row-level locking.
8. **Cart Clearing on Explicit Logout (`FR-CART-04`, `BR-09`, `DEC-10`):** Clearing `CART_ITEM` rows when a customer explicitly logs out is driven by the logout workflow (session-expiration clearing is not a mandatory requirement).
9. **Role-Scoped Ownership & Conditional Nulls (`FR-AUTH-05`, `BR-10`):** Ensuring `phone` and `shipping_address` are non-null for `Customer` users (and optional for `Admin` users), public signup creates `Customer` accounts only, and only `Customer` users own `CART`/`CUSTOMER_ORDER` records requires role-conditional check constraints and server-side RBAC.
10. **In-Memory Mock Credit Card Validation (`FR-CHK-02`, `BR-11`, `DEC-07`):** Validating credit card numbers using the Luhn algorithm and expiry dates in `MM/YY` format (rejecting expired cards, mock only with no real gateway) without storing full card numbers, `card_last4`, or CVV—persisting only `payment_status`—is enforced at the checkout service layer.

---

## 4. Remaining Uncertainties & Open Questions

All Phase 1 and Phase 2 conceptual design decisions (`DEC-01` through `DEC-11`) have been finalized and synchronized across [docs/requirements.md](../requirements.md), [docs/ERD/erd.md](erd.md), and this document.

- **Blocking Unresolved Decisions:** **None.** The conceptual model is complete and ready for Phase 3 physical schema design.
- **Optional Proposed Enhancement (`DEC-12`):** `PUBLISHER_ORDER.confirmed_by` (nullable FK → Admin `USER`) was evaluated as an optional **proposed enhancement** (not an official assignment requirement) and was intentionally **omitted** from the final Phase 4 PostgreSQL schema (`database/schema/schema.sql`).
