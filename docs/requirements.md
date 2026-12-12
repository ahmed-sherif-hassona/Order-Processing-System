# Phase 1: Requirements Analysis — Online Bookstore / Order Processing System

**Document Status:** Phase 1 Deliverable (Requirements Analysis)  
**Target Database:** PostgreSQL  
**Application Type:** Web Application  

> **Convention Used in This Document:**  
> Every requirement and rule is explicitly labeled to separate official assignment specifications from team assumptions or proposed design decisions:
> - **`[Official]`** — Directly mandated by the project assignment.
> - **`[Proposed]`** — Recommended clarification, integrity safeguard, or design decision to resolve an ambiguity or enforce sound database engineering.
> - **`[Needs Decision]`** — Unspecified in the assignment and requires explicit agreement before Phase 2/implementation.

---

## 1. Project Overview

### 1.1 Purpose
The **Online Bookstore / Order Processing System** is a PostgreSQL-backed web application that supports book inventory management, automated stock replenishment through publishers, customer browsing and shopping cart management, atomic order checkout, customer order history tracking, and administrative sales and inventory reporting.

### 1.2 Scope
- **In Scope `[Official]`:**
  - Role-based web application supporting **Admin** and **Customer** users.
  - Book catalog management with ISBN, title, one or more authors, publisher details, publication year, selling price, category, stock quantity, and minimum stock threshold.
  - Automatic creation of publisher replenishment orders when stock drops below a book's minimum threshold, using a fixed reorder quantity, and manual admin confirmation to replenish stock.
  - Multi-criteria book search (ISBN, title, category, author, publisher) for both Admins and Customers.
  - Customer registration, authentication, profile/password management, shopping cart management, checkout with mock/test credit card validation, order history viewing, and cart clearing on logout.
  - Generation of five (5) specified administrative reports.
- **Out of Scope `[Official]` / `[Proposed]`:**
  - **Publisher user accounts:** Publishers are external entities only and do not log into the system `[Official]`.
  - **Real payment processing / PCI-DSS card storage:** Real credit card charging and storing full credit card numbers or CVV values are explicitly out of scope; academic mock/test validation is used instead `[Proposed]`.
  - **Unsolicited extra features:** Wishlist, reviews/ratings, promo codes, shipping carrier tracking, returns/refunds, or email/SMS gateways are excluded unless later added to the assignment `[Proposed]`.

---

## 2. System Actors and Their Responsibilities

| Actor | Type | Account Required? | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **Admin** | Internal System User | Yes `[Official]` | Manages the book catalog (add/modify books, set minimum stock thresholds, update stock), confirms pending publisher replenishment orders, searches books, and generates all five administrative reports. |
| **Customer** | Internal System User | Yes `[Official]` | Registers an account, logs in/out, edits personal profile and password, searches books, manages a shopping cart (add, view, remove items), completes checkout, and views their own order history. |
| **Publisher** | External Entity | **No** `[Official]` | Supplies books to the bookstore. Represented in the system solely as reference data (name, address, telephone numbers) linked to books and replenishment orders. |

> **Note on Unauthenticated Visitors `[Proposed]`:** Unauthenticated visitors may access the registration and login interfaces. Whether unauthenticated visitors may browse/search the book catalog before logging in is documented in [Section 9 (DEC-08)](#9-ambiguities-and-design-decisions).

---

## 3. Functional Requirements

### 3.1 Authentication and Account Management

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-AUTH-01** | `[Official]` | **Customer Registration:** The system shall allow a new customer to register by providing a username, password, first name, last name, email address, phone number, and shipping address. |
| **FR-AUTH-02** | `[Official]` | **User Login:** The system shall restrict login to registered users (Admins and Customers) by validating their credentials before granting access to role-appropriate functionality. |
| **FR-AUTH-03** | `[Official]` | **Edit Personal Information:** The system shall allow an authenticated customer to update their personal information, including first name, last name, email address, phone number, shipping address, and password. |
| **FR-AUTH-04** | `[Official]` | **Logout and Cart Clearing:** The system shall allow authenticated users to log out; when a customer logs out, the system shall immediately clear all items in their current shopping cart. |
| **FR-AUTH-05** | `[Proposed]` | **Role Enforcement:** The system shall enforce role-based access control so that Customers cannot access Admin features or other customers' data, and Admins are provisioned separately from public customer self-registration. |

### 3.2 Book Catalog and Inventory Management (Admin)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-BOOK-01** | `[Official]` | **Add Book:** The system shall allow an Admin to add a new book with ISBN, title, one or more authors, publisher (name, address, telephone numbers), publication year, selling price, category, stock quantity, and minimum stock threshold. |
| **FR-BOOK-02** | `[Official]` | **Allowed Categories:** The system shall restrict every book's category to one of five values: `Science`, `Art`, `Religion`, `History`, or `Geography`. |
| **FR-BOOK-03** | `[Official]` | **Modify Book Information:** The system shall allow an Admin to update existing book attributes (such as title, authors, publisher, publication year, selling price, category, and minimum stock threshold) and modify stock quantities. |
| **FR-BOOK-04** | `[Official]` | **Reject Negative Stock:** The system shall reject any stock update or order deduction that would cause a book's stock quantity to become negative (`stock < 0`). |

### 3.3 Automated Publisher Replenishment (Admin / System)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-INV-01** | `[Official]` | **Automatic Replenishment Order Creation:** When a book's stock drops below its minimum stock threshold, the system shall automatically create a publisher replenishment order for that book. *(See [DEC-02](#9-ambiguities-and-design-decisions) for threshold-crossing semantics.)* |
| **FR-INV-02** | `[Official]` `[Needs Decision]` | **Fixed Reorder Quantity:** Each automatically generated publisher replenishment order shall use a fixed reorder quantity. *(The exact numeric value is not specified by the assignment and must be agreed upon; see [DEC-01](#9-ambiguities-and-design-decisions).)* |
| **FR-INV-03** | `[Official]` | **Confirm Publisher Order:** The system shall allow an Admin to confirm a pending publisher replenishment order, which increases the corresponding book's stock quantity by the ordered quantity. |
| **FR-INV-04** | `[Proposed]` | **Prevent Duplicate Confirmation:** The system shall ensure that a publisher replenishment order can be confirmed at most once; attempting to confirm an already-confirmed order shall be rejected without increasing stock again. |

### 3.4 Book Search (Admin & Customer)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-SRCH-01** | `[Official]` | **Search Books:** The system shall allow both Admins and Customers to search for books by: (a) ISBN, (b) title, (c) category, (d) author, and (e) publisher. |
| **FR-SRCH-02** | `[Proposed]` | **Search Usability & Combined Filters:** Searches on text fields (title, author, publisher) should support case-insensitive partial matching, while ISBN and category support exact matching; combining multiple criteria simultaneously should be supported. |

### 3.5 Shopping Cart Management (Customer)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-CART-01** | `[Official]` | **Add Item to Cart:** The system shall allow an authenticated customer to add a book (with a positive quantity) to their shopping cart. |
| **FR-CART-02** | `[Official]` | **View Cart & Prices:** The system shall allow a customer to view their current shopping cart, displaying each item's details, individual unit price, line subtotal, and the overall total price of the cart. |
| **FR-CART-03** | `[Official]` | **Remove Item from Cart:** The system shall allow a customer to remove items from their shopping cart. |
| **FR-CART-04** | `[Official]` | **Clear Cart on Logout:** The system shall automatically remove all items from the customer's shopping cart when the customer logs out. |

### 3.6 Checkout and Order History (Customer)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-CHK-01** | `[Official]` | **Checkout Payment Input:** The system shall allow an authenticated customer to initiate checkout by providing a credit card number and expiry date. |
| **FR-CHK-02** | `[Official]` `[Proposed]` | **Mock Payment Validation & Non-Persistence:** The system shall validate the provided credit card number and expiry date using mock/test validation rules (e.g., format/checksum and non-expired date) without ever storing real full credit card numbers or CVV values. |
| **FR-CHK-03** | `[Official]` | **Checkout Validation & Stock Deduction:** Upon checkout, the system shall verify that the cart is non-empty, payment validation succeeds, and every requested book has sufficient available stock; upon success, it shall deduct the purchased quantities from book stock, record the completed order, and clear the customer's cart. |
| **FR-CHK-04** | `[Proposed]` | **Atomic Checkout:** Checkout shall execute atomically as a single database transaction—either all validations pass, all stock deductions succeed, and the order is recorded, or the entire transaction rolls back with no partial stock deduction or partial order creation. |
| **FR-ORD-01** | `[Proposed]` | **Historical Price Preservation:** Completed order line items shall capture and preserve the book's selling price at the time of checkout so that later price changes to the book do not alter past orders or historical sales totals. |
| **FR-ORD-02** | `[Official]` | **View Order History:** The system shall allow an authenticated customer to view their own past orders, including order number, order date, book ISBN, book title/name, quantity, individual/historical price, total order price, and relevant order details. |

### 3.7 Administrative Reports (Admin)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-RPT-01** | `[Official]` | **Sales Summary by Date Range:** Generate a report displaying the total number of books sold and the total sales amount within a user-specified start and end date range. |
| **FR-RPT-02** | `[Official]` | **Top 5 Customers (Last 3 Months):** Generate a report listing the top five (5) customers ranked by total purchase amount during the last three (3) months. |
| **FR-RPT-03** | `[Official]` | **Top 3 Selling Books in a Category:** Generate a report listing the top three (3) selling books within a selected valid category. |
| **FR-RPT-04** | `[Official]` | **Publisher Order Count for a Book:** Generate a report displaying the total number of times a specific book (identified by ISBN) has been ordered from its publisher. |
| **FR-RPT-05** | `[Official]` | **Pending Publisher Orders:** Generate a report listing all pending (unconfirmed) publisher replenishment orders, showing order ID, book ISBN, ordered quantity, and order date. |

---

## 4. Non-Functional Requirements

| ID | Category | Tag | Requirement Description |
| :--- | :--- | :--- | :--- |
| **NFR-01** | **ACID & Data Integrity** | `[Proposed]` | All state-changing financial and inventory operations (checkout, stock adjustments, replenishment order confirmation) shall leverage PostgreSQL ACID transactions and database-level constraints to guarantee consistency. |
| **NFR-02** | **Concurrency Control** | `[Proposed]` | The system shall safely handle concurrent requests (e.g., two customers purchasing the last remaining copies simultaneously, or two admins attempting to confirm the same publisher order) without overselling stock or double-incrementing inventory. |
| **NFR-03** | **Security & Access Control** | `[Proposed]` | Passwords shall be stored using a strong one-way salted cryptographic hash (never plaintext). Every protected operation shall verify authentication and role/ownership authorization on the server side. |
| **NFR-04** | **Payment Data Safety** | `[Proposed]` | The system shall never persist real full credit card numbers (PAN) or CVV codes in the database, application logs, or error traces. |
| **NFR-05** | **Performance** | `[Proposed]` | Book searches and administrative reports shall return results promptly for academic dataset sizes by indexing key lookup and join attributes (ISBN, title, category, author, publisher, order dates). |
| **NFR-06** | **Usability** | `[Proposed]` | The web interface shall provide clear, actionable feedback for validation errors (e.g., insufficient stock, negative stock rejection, invalid category, expired card, unauthorized access). |
| **NFR-07** | **Maintainability** | `[Proposed]` | Requirements, database artifacts (schema, triggers, procedures, queries), backend logic, and frontend views shall be modularly organized to support academic review and testing. |

---

## 5. Business Rules

| Rule ID | Tag | Business Rule |
| :--- | :--- | :--- |
| **BR-01** | `[Official]` | **Fixed Category Set:** A book's category must be one of: `Science`, `Art`, `Religion`, `History`, or `Geography`. No other category values are permitted. |
| **BR-02** | `[Official]` | **Authorship & Publisher Cardinality:** Every book must have at least one author (one or more) and must be associated with a publisher having a name, address, and telephone number(s). |
| **BR-03** | `[Official]` | **Non-Negative Stock:** A book's stock quantity must always be greater than or equal to zero (`stock >= 0`). Any operation that would produce negative stock must be rejected. |
| **BR-04** | `[Proposed]` | **Non-Negative Threshold & Positive Pricing:** A book's minimum stock threshold must be `>= 0`, its selling price must be `> 0`, and any cart or order item quantity must be a positive integer (`>= 1`). |
| **BR-05** | `[Official]` `[Needs Decision]` | **Automatic Replenishment Trigger:** When a book's stock drops below its minimum threshold, a publisher replenishment order is automatically created for a fixed reorder quantity. *(Proposed refinement: trigger strictly on crossing from `>= threshold` to `< threshold` to prevent duplicate orders on consecutive drops; see [DEC-01](#9-ambiguities-and-design-decisions) and [DEC-02](#9-ambiguities-and-design-decisions).)* |
| **BR-06** | `[Official]` `[Proposed]` | **Single-Confirmation Replenishment:** Confirming a publisher replenishment order transitions its status from `Pending` to `Confirmed` and increases the book's stock by the ordered quantity exactly once. Already-confirmed orders cannot be confirmed again. |
| **BR-07** | `[Official]` `[Proposed]` | **All-or-Nothing Checkout:** A customer checkout succeeds only if the cart is non-empty, payment validation passes, and every book in the cart has sufficient stock (`available_stock >= requested_quantity`). If any check fails, no stock is deducted and no order is created. |
| **BR-08** | `[Proposed]` | **Immutable Historical Order Prices:** When an order is placed, the unit selling price of each book at that moment is permanently recorded on the order item. Later edits to a book's catalog price must never modify past order prices or historical revenue reports. |
| **BR-09** | `[Official]` | **Cart Cleared on Logout:** A customer's shopping cart is ephemeral across sessions and must be cleared immediately upon logout. |
| **BR-10** | `[Proposed]` | **Strict Authorization Boundaries:** Only Admins may add/edit books, modify stock, confirm publisher orders, or run administrative reports. Customers may only view/edit their own profile, manage their own cart, check out their own cart, and view their own order history. |
| **BR-11** | `[Proposed]` | **No Real Card Storage:** Credit card validation at checkout is strictly mock/test-based for this academic project. Full credit card numbers and CVV values must never be stored. |
| **BR-12** | `[Official]` | **External Publishers:** Publishers are external entities and do not hold user accounts or login credentials in the system. |

---

## 6. Data Requirements

> **Note:** This section defines conceptual entities, attributes, and relationships for requirements analysis only. Physical database tables, column types, and SQL definitions will be designed in Phase 2.

### 6.1 Conceptual Entities and Attributes

1. **User (Admin / Customer)**
   - Unique identifier, username (unique), password hash, role (`Admin` or `Customer`).
   - Customer profile attributes `[Official]`: first name, last name, email address (unique `[Proposed]`), phone number, shipping address.
2. **Publisher**
   - Unique identifier, publisher name `[Official]`, address `[Official]`, one or more telephone numbers `[Official]`.
3. **Author**
   - Unique identifier, author name `[Official]`.
4. **Book**
   - ISBN (unique natural identifier) `[Official]`, title `[Official]`, publication year `[Official]`, selling price `[Official]`, category (`Science`, `Art`, `Religion`, `History`, `Geography`) `[Official]`, current stock quantity `[Official]`, minimum stock threshold `[Official]`, associated Publisher `[Official]`.
5. **Shopping Cart & Cart Item**
   - Associated Customer `[Official]`, list of Cart Items where each item references a Book (ISBN) and a positive quantity `[Official]`.
   - Derived display values: unit selling price (from current Book catalog), line subtotal (`quantity * current_unit_price`), and total cart price `[Official]`.
6. **Customer Order & Order Item**
   - **Customer Order:** unique order number `[Official]`, associated Customer `[Official]`, order date/timestamp `[Official]`, total order price `[Official]`, non-sensitive payment confirmation metadata (e.g., validation status / masked last 4 digits if desired—never full card number or CVV) `[Proposed]`.
   - **Order Item:** associated Customer Order, Book (ISBN) `[Official]`, quantity purchased `[Official]`, historical unit selling price captured at checkout `[Proposed]`.
7. **Publisher Replenishment Order**
   - Unique order ID `[Official]`, associated Book (ISBN) `[Official]`, associated Publisher (derived from or linked to the book) `[Official]`, ordered quantity (fixed reorder quantity) `[Official]`, order date/timestamp `[Official]`, status (`Pending` or `Confirmed`) `[Official]`, confirmation date/timestamp `[Proposed]`.

### 6.2 Key Conceptual Relationships

- **Publisher — Book (`1 : N`):** Each book is published by one publisher; a publisher can publish many books.
- **Publisher — Telephone Number (`1 : N`) `[Proposed]`:** A publisher can have one or more telephone numbers (reflecting the assignment's plural "telephone numbers").
- **Book — Author (`M : N`):** Each book has **one or more** authors; an author may write multiple books.
- **Customer — Shopping Cart (`1 : 1` active cart):** Each customer has at most one active shopping cart, containing zero or more distinct books as cart items.
- **Customer — Customer Order (`1 : N`):** A customer can place many orders; each order belongs to exactly one customer.
- **Customer Order — Book (via Order Item, `M : N`):** Each order contains one or more books with quantities and historical unit prices.
- **Book — Publisher Replenishment Order (`1 : N`):** A book can have zero or more replenishment orders over time; each replenishment order is for one specific book from its publisher.

---

## 7. Main System Workflows

### 7.1 Customer Registration, Login, and Profile Management
1. **Registration:** Unauthenticated user submits username, password, first name, last name, email, phone, and shipping address. System validates uniqueness and required fields, hashes the password, creates a `Customer` account, and confirms registration.
2. **Login:** Registered user submits credentials. System verifies username and password hash and establishes an authenticated session scoped to their role (`Admin` or `Customer`).
3. **Profile Update:** Authenticated customer edits personal details and/or password. System validates inputs, re-hashes the password if changed, and saves updates strictly to the authenticated customer's own record.

### 7.2 Book Search and Shopping Cart Management
1. **Search:** Authenticated Customer (or Admin) enters one or more search criteria (ISBN, title, category, author, publisher). System returns matching books with current availability and pricing.
2. **Add to Cart:** Customer selects a book and quantity. System verifies the book exists and quantity is positive (and optionally checks against current stock), then adds or increments the item in the customer's cart.
3. **View Cart:** Customer views all cart items with individual unit prices, line subtotals, and the overall total price.
4. **Remove from Cart:** Customer removes an item from the cart; totals recalculate immediately.

### 7.3 Atomic Customer Checkout and Automatic Replenishment
1. Customer opens checkout and enters a credit card number and expiry date.
2. System initiates an atomic transaction:
   - Verifies the cart is not empty.
   - Runs mock/test validation on the credit card number format and confirms the expiry date has not passed (without storing the full card number or CVV).
   - Locks/checks stock for every book in the cart to confirm `available_stock >= requested_quantity`.
   - If any validation fails, the entire transaction rolls back and returns a clear error; stock and cart remain unchanged.
   - Deducts each item's quantity from the corresponding book's stock.
   - If any book's stock crosses below its minimum stock threshold (per [BR-05](#5-business-rules) and [DEC-02](#9-ambiguities-and-design-decisions)), the system automatically inserts a `Pending` publisher replenishment order for that book with the fixed reorder quantity.
   - Creates the completed Customer Order and Order Items, recording the current selling price of each book as its historical price and computing the total order price.
   - Clears the customer's shopping cart.
3. Transaction commits, and the customer receives their order number and confirmation.

### 7.4 Customer Logout
1. Authenticated customer clicks Logout.
2. System clears all items in the customer's current shopping cart.
3. System terminates the customer's authenticated session.

### 7.5 Admin Book Creation and Stock Modification
1. **Add Book:** Admin submits book details (ISBN, title, author(s), publisher details, publication year, selling price, valid category, initial stock, and minimum stock threshold). System validates all constraints and saves the book.
2. **Modify Book / Stock:** Admin updates book metadata or adjusts stock quantity.
   - If the resulting stock would be `< 0`, the system rejects the update (`BR-03`).
   - If a valid stock reduction causes stock to cross below the book's minimum stock threshold, the system automatically creates a `Pending` publisher replenishment order with the fixed reorder quantity (`BR-05`).

### 7.6 Admin Publisher Order Confirmation
1. Admin views the list of pending publisher replenishment orders (`FR-RPT-05`).
2. Admin selects a `Pending` order and clicks Confirm.
3. Within an atomic transaction, the system verifies the order's current status is `Pending`.
   - If already `Confirmed`, the system rejects the request and makes no stock change (`BR-06`).
   - If `Pending`, the system updates the order status to `Confirmed` (recording confirmation time) and increases the book's stock by the order's quantity.

### 7.7 Administrative Report Generation
1. Admin selects one of the five reports and provides required parameters (e.g., date range for Report 1, category for Report 3, ISBN for Report 4).
2. System verifies Admin authorization and executes the corresponding query against historical order/replenishment data.
3. System renders the formatted report results.

---

## 8. System Constraints and Integrity Requirements

### 8.1 Domain and Check Constraints
- Book category must be in `{'Science', 'Art', 'Religion', 'History', 'Geography'}`.
- Book stock quantity `>= 0`.
- Book minimum stock threshold `>= 0`.
- Book selling price `> 0`.
- Cart item quantity `>= 1`, Customer order item quantity `>= 1`, Publisher replenishment order quantity `> 0`.
- Publication year must be a valid reasonable year (e.g., `> 0` and `<= current_year` `[Proposed]`).
- Publisher replenishment order status must be in `{'Pending', 'Confirmed'}`.
- Credit card expiry date must not be in the past at the moment of checkout `[Proposed]`.

### 8.2 Uniqueness and Entity Integrity
- Every book is uniquely identified by its ISBN.
- Every user account has a unique username (and unique email address `[Proposed]`).
- Every customer order has a unique order number; every publisher replenishment order has a unique order ID.
- A single customer's shopping cart may not contain duplicate rows for the same ISBN (adding the same book again increments quantity instead) `[Proposed]`.

### 8.3 Referential Integrity
- Every book must reference an existing publisher and have at least one associated author.
- Every cart item, customer order item, and publisher replenishment order must reference an existing book.
- Every cart and customer order must reference an existing customer.
- Books referenced by completed customer orders or publisher replenishment orders must not be hard-deleted in a way that corrupts historical orders or reporting `[Proposed]`.

### 8.4 Transactional and Concurrency Integrity
- **Atomic Checkout:** All stock checks, stock deductions, automatic replenishment order insertions, order/item creation, and cart clearing happen in one atomic transaction.
- **Prevent Overselling:** Concurrent checkouts for the same book must serialize stock checks/deductions (e.g., row-level locking in PostgreSQL) so stock never drops below zero.
- **Idempotent/Guarded Order Confirmation:** Concurrent attempts by Admins to confirm the same `Pending` publisher order must allow at most one confirmation to succeed and increment stock.

### 8.5 Security and Authorization Integrity
- Customers must be blocked (HTTP 403 / authorization error) from all Admin endpoints, stock management actions, publisher order confirmations, and administrative reports.
- Customers must be blocked from viewing or modifying another customer's profile, shopping cart, or order history (ownership verified against the authenticated session user, never trusting client-supplied customer IDs alone).
- Full credit card numbers and CVV values must never be stored in the database or logs.

---

## 9. Ambiguities and Design Decisions

The following items are either unspecified or ambiguous in the official assignment. Each item includes the ambiguity, options considered, and a proposed default decision to be confirmed before Phase 2.

| ID | Topic | Status | Ambiguity / Issue | Proposed Decision / Options |
| :--- | :--- | :--- | :--- | :--- |
| **DEC-01** | **Fixed Reorder Quantity** | `[Needs Decision]` | The assignment mandates using a "fixed reorder quantity" for automatic publisher orders, but does **not** specify the exact number. | **Needs agreement:** Agree on a single global constant (e.g., `50` copies) or a system-configured constant before Phase 2 schema/trigger design. |
| **DEC-02** | **Threshold-Crossing Condition & Repeated Drops** | `[Needs Decision]` | Two related ambiguities exist: **(1) Boundary:** Does replenishment trigger strictly when `new_stock < threshold` ("drops below") or also when `new_stock == threshold`? **(2) Repeated drops:** If stock is already below threshold (e.g., threshold = 10, stock drops from 8 to 5 while an order is still pending), should another order be created? | **Proposed:** Use **strict threshold-crossing**: trigger only when `old_stock >= threshold AND new_stock < threshold` (so equality `new_stock == threshold` does *not* trigger, and subsequent drops while already below threshold do *not* spam duplicate pending orders). *Alternative:* Trigger whenever `new_stock < threshold` and no `Pending` order exists for that ISBN. Confirm before Phase 2. |
| **DEC-03** | **Initial Stock Below Threshold on Book Creation** | `[Needs Decision]` | If an Admin adds a brand-new book with initial `stock < threshold`, should a publisher replenishment order be created immediately? | **Proposed:** Do **not** auto-order on initial insert (or allow Admin to set initial stock `>= threshold`); trigger replenishment only on stock reductions (`UPDATE`). Confirm with team/instructor. |
| **DEC-04** | **Report 3 Ranking Metric & Tie-Breaking** | `[Needs Decision]` | "Top three selling books in a selected category" does not specify whether ranking is by **total units sold** or **total sales revenue**, nor how ties are broken, nor whether a time window applies. | **Proposed:** Rank by **total units sold** across all completed orders (all-time), breaking ties by total revenue descending and then ISBN ascending. |
| **DEC-05** | **Report 2 ("Last Three Months") Window** | `[Needs Decision]` | "Last three months" could mean a rolling 3-month interval from the current timestamp (e.g., `NOW() - 3 months`) or the last 3 completed calendar months. | **Proposed:** Use a **rolling 3-month interval** ending at the current timestamp (`[now - 3 months, now]`). |
| **DEC-06** | **Report 4 ("Number of Times Ordered from Publisher")** | `[Needs Decision]` | Does "number of times a specific book was ordered from its publisher" count all replenishment orders (both `Pending` and `Confirmed`) or only `Confirmed` orders? | **Proposed:** Count **all** replenishment order records (`Pending` + `Confirmed`) for that ISBN, since a pending order has already been placed with the publisher. Confirm if only `Confirmed` orders should be counted. |
| **DEC-07** | **Mock Credit Card Validation Rules** | `[Proposed]` | The assignment requires checkout with credit card number and expiry date without specifying validation rules or storage. | **Proposed:** Validate card number format (e.g., 13–19 digits passing Luhn check or test-card pattern) and expiry date (`MM/YY` in the current or future month). **Never** store full card numbers or CVV; optionally store only a validation flag or masked last 4 digits. |
| **DEC-08** | **Unauthenticated Book Search & Admin Provisioning** | `[Proposed]` | The assignment states "Login for registered users only" and lists search under both Admin and Customer. It does not specify whether guests can search before logging in, nor how Admins are created. | **Proposed:** Require login for cart, checkout, order history, and admin actions; optionally allow read-only search for guests or restrict search to logged-in users (confirm preference). Provision Admin accounts via seed data/manual setup rather than public registration. |
| **DEC-09** | **Multiple Publisher Telephone Numbers** | `[Proposed]` | The assignment states publishers have "telephone numbers" (plural). | **Proposed:** Model publisher telephone numbers as a multi-valued attribute (one-to-many) so a publisher can store one or more phone numbers. |
| **DEC-10** | **Cart Clearing on Session Timeout** | `[Proposed]` | The assignment explicitly requires clearing the cart on logout, but does not mention automatic session expiration. | **Proposed:** Always clear the cart on explicit logout (`FR-AUTH-04`). Optionally clear on session expiration if server-side session expiry hooks are used. |

---

## 10. Acceptance Criteria / Test Scenarios

Each scenario below defines observable pass/fail criteria mapped to the functional requirements and business rules.

| Scenario ID | Covers | Preconditions | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **AT-01** | `FR-BOOK-01`, `FR-BOOK-02`, `BR-01`, `BR-02` | Logged in as Admin. | Add a book with valid ISBN, title, 2 authors, publisher (name, address, 2 phone numbers), year, price, category `Science`, stock `20`, threshold `5`. Then attempt to add a book with category `Fiction`. | First book is saved with both authors and publisher info. Second book is rejected due to invalid category. |
| **AT-02** | `FR-BOOK-03`, `FR-BOOK-04`, `BR-03` | Logged in as Admin; Book A has stock `5`. | Attempt to update Book A's stock to `-1` (or reduce by `6`). | Update is rejected with a clear error; Book A's stock remains `5`. |
| **AT-03** | `FR-INV-01`, `FR-INV-02`, `BR-05`, `DEC-02` | Book A has stock `10`, threshold `10`, fixed reorder quantity `Q`. | (a) Reduce stock to `10` (equal to threshold). (b) Reduce stock from `10` to `9` (crosses below threshold). (c) Reduce stock from `9` to `7` (already below threshold). | (a) No replenishment order created. (b) Exactly one `Pending` publisher order is automatically created for Book A with quantity `Q`. (c) Under strict threshold-crossing (`DEC-02`), no second duplicate order is created. |
| **AT-04** | `FR-INV-03`, `FR-INV-04`, `BR-06` | Pending publisher order `P1` exists for Book A (stock `9`, ordered quantity `Q`). | Logged in as Admin: (a) Confirm `P1`. (b) Attempt to confirm `P1` a second time. | (a) `P1` transitions to `Confirmed` and Book A's stock becomes `9 + Q`. (b) Second confirmation is rejected and Book A's stock remains `9 + Q`. |
| **AT-05** | `FR-AUTH-01`, `FR-AUTH-02`, `FR-AUTH-03` | No account exists for `alice`. | (a) Attempt login as `alice`. (b) Register `alice` with all required fields. (c) Log in as `alice`. (d) Update shipping address and password; log out and log in with new password. | (a) Login rejected. (b) Registration succeeds. (c) Login succeeds. (d) Profile updated; old password fails and new password succeeds. |
| **AT-06** | `FR-SRCH-01` | Books exist across multiple categories, authors, and publishers. | Search as Customer and as Admin by: ISBN, title, category, author, and publisher. | Each criterion accurately returns all matching books and excludes non-matching books. |
| **AT-07** | `FR-CART-01`, `FR-CART-02`, `FR-CART-03`, `FR-CART-04`, `BR-09` | Logged in as Customer `alice`. | Add 2 copies of Book A (\$20) and 1 copy of Book B (\$15). View cart. Remove Book B. View cart. Log out and log back in. | Cart shows individual prices and total (\$55), then updates to \$40 after removal. After logout and re-login, cart is empty. |
| **AT-08** | `FR-CHK-01`, `FR-CHK-02`, `FR-CHK-03`, `FR-CHK-04`, `BR-07`, `BR-11` | Customer `alice` has Book A (qty 2, stock 5) and Book B (qty 3, stock 2) in cart. | (a) Attempt checkout with valid test card. (b) Adjust Book B qty to 2, attempt checkout with an expired card. (c) Retry with valid test card and future expiry date. | (a) Checkout fails atomically due to insufficient stock for Book B; Book A's stock remains `5` and no order is created. (b) Checkout fails due to expired card; stock unchanged. (c) Checkout succeeds; Book A stock becomes `3`, Book B stock becomes `0`, order is created, cart is cleared, and no full card number/CVV is stored. |
| **AT-09** | `FR-ORD-01`, `FR-ORD-02`, `BR-08` | Customer `alice` completed an order containing Book A at \$20. | Admin updates Book A's selling price to \$30. `alice` views her order history. | `alice`'s past order still displays Book A's historical unit price of \$20 and the original order total. |
| **AT-10** | `FR-AUTH-05`, `BR-10` | Logged in as Customer `alice`; Customer `bob` has existing orders. | Attempt to: (a) access Admin book-creation endpoint, (b) confirm a publisher order, (c) run Admin reports, (d) view `bob`'s order history or edit `bob`'s profile. | All four attempts are denied with an authorization error. |
| **AT-11** | `FR-RPT-01` – `FR-RPT-05` | Seeded dataset with known orders across dates/categories/customers and pending/confirmed publisher orders. | Logged in as Admin, run all 5 reports. | (1) Exact total books sold and revenue for date range; (2) Top 5 customers over last 3 months; (3) Top 3 selling books in selected category; (4) Exact count of publisher orders for chosen ISBN; (5) All and only `Pending` publisher orders with order ID, ISBN, quantity, and date. |
