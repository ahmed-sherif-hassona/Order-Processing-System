# Phase 1: Requirements Analysis — Online Bookstore / Order Processing System

**Document Status:** Phase 1 Deliverable (Requirements Analysis)  
**Target Database:** PostgreSQL  
**Application Type:** Web Application  

> **Convention Used in This Document:**  
> Every requirement and rule is explicitly labeled to separate official assignment specifications from agreed project decisions and unresolved proposals:
> - **`[Official]`** — Directly mandated by the project assignment.
> - **`[Agreed Decision]`** — Agreed project decision resolving an assignment ambiguity or unspecified detail (not an official assignment requirement).
> - **`[Proposed]`** — Recommended clarification, integrity safeguard, or design proposal not yet formally finalized.
> - **`[Needs Decision]`** — Unspecified in the assignment and still requiring explicit agreement before Phase 2/implementation.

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

> **Note on Unauthenticated Visitors `[Agreed Decision]`:** Per [Section 9 (DEC-08)](#9-ambiguities-and-design-decisions), unauthenticated visitors may browse and search the book catalog as well as access the registration and login interfaces. Authentication is required for all customer-specific operations (cart management, checkout, profile management, and order history) and all Admin operations.

---

## 3. Functional Requirements

### 3.1 Authentication and Account Management

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-AUTH-01** | `[Official]` | **Customer Registration:** The system shall allow a new customer to register by providing a username, password, first name, last name, email address, phone number, and shipping address. |
| **FR-AUTH-02** | `[Official]` | **User Login:** The system shall restrict login to registered users (Admins and Customers) by validating their credentials before granting access to role-appropriate functionality. |
| **FR-AUTH-03** | `[Official]` | **Edit Personal Information:** The system shall allow an authenticated customer to update their personal information, including first name, last name, email address, phone number, shipping address, and password. |
| **FR-AUTH-04** | `[Official]` | **Logout and Cart Clearing:** The system shall allow authenticated users to log out; when a customer logs out, the system shall immediately clear all items in their current shopping cart. |
| **FR-AUTH-05** | `[Proposed]` `[Agreed Decision]` | **Role Enforcement & Admin Provisioning:** The system shall enforce role-based access control so that Customers cannot access Admin features or other customers' data. *(Agreed project decision per [DEC-08](#9-ambiguities-and-design-decisions): public signup creates `Customer` accounts only, while `Admin` accounts are provisioned administratively.)* |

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
| **FR-INV-01** | `[Official]` `[Agreed Decision]` | **Automatic Replenishment Order Creation:** When a book's stock drops below its minimum stock threshold, the system shall automatically create a publisher replenishment order for that book. *(Agreed project decision per [DEC-02](#9-ambiguities-and-design-decisions) & [DEC-03](#9-ambiguities-and-design-decisions): triggered on stock updates only when `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock`; not triggered on initial book insertion, on reaching exact equality, or on further decreases while already below threshold.)* |
| **FR-INV-02** | `[Official]` `[Agreed Decision]` | **Fixed Reorder Quantity:** Each automatically generated publisher replenishment order shall use a fixed reorder quantity. *(Agreed project decision per [DEC-01](#9-ambiguities-and-design-decisions): fixed at **10 copies** per automatically generated publisher order.)* |
| **FR-INV-03** | `[Official]` | **Confirm Publisher Order:** The system shall allow an Admin to confirm a pending publisher replenishment order, which increases the corresponding book's stock quantity by the ordered quantity. |
| **FR-INV-04** | `[Proposed]` | **Prevent Duplicate Confirmation:** The system shall ensure that a publisher replenishment order can be confirmed at most once; attempting to confirm an already-confirmed order shall be rejected without increasing stock again. |

### 3.4 Book Search (Admin & Customer)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-SRCH-01** | `[Official]` `[Agreed Decision]` | **Search Books:** The system shall allow both Admins and Customers to search for books by: (a) ISBN, (b) title, (c) category, (d) author, and (e) publisher. *(Agreed project decision per [DEC-08](#9-ambiguities-and-design-decisions): unauthenticated visitors are also allowed to browse and search books, while customer-specific operations require authentication.)* |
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
| **FR-CHK-02** | `[Official]` `[Agreed Decision]` | **Mock Payment Validation & Non-Persistence:** The system shall validate the provided credit card number and expiry date using mock/test validation only (no real payment gateway). *(Agreed project decision per [DEC-07](#9-ambiguities-and-design-decisions): validate card numbers using the Luhn algorithm, validate expiry dates in `MM/YY` format rejecting expired cards, never store full card numbers, `card_last4`, or CVV, and persist only the payment outcome/status.)* |
| **FR-CHK-03** | `[Official]` | **Checkout Validation & Stock Deduction:** Upon checkout, the system shall verify that the cart is non-empty, payment validation succeeds, and every requested book has sufficient available stock; upon success, it shall deduct the purchased quantities from book stock, record the completed order, and clear the customer's cart. |
| **FR-CHK-04** | `[Proposed]` | **Atomic Checkout:** Checkout shall execute atomically as a single database transaction—either all validations pass, all stock deductions succeed, and the order is recorded, or the entire transaction rolls back with no partial stock deduction or partial order creation. |
| **FR-ORD-01** | `[Proposed]` | **Historical Price Preservation:** Completed order line items shall capture and preserve the book's selling price at the time of checkout so that later price changes to the book do not alter past orders or historical sales totals. |
| **FR-ORD-02** | `[Official]` | **View Order History:** The system shall allow an authenticated customer to view their own past orders, including order number, order date, book ISBN, book title/name, quantity, individual/historical price, total order price, and relevant order details. |

### 3.7 Administrative Reports (Admin)

| ID | Tag | Requirement Description |
| :--- | :--- | :--- |
| **FR-RPT-01** | `[Official]` | **Sales Summary by Date Range:** Generate a report displaying the total number of books sold and the total sales amount within a user-specified start and end date range. |
| **FR-RPT-02** | `[Official]` `[Agreed Decision]` | **Top 5 Customers (Last 3 Months):** Generate a report listing the top five (5) customers ranked by total purchase amount during the last three (3) months. *(Agreed project decision per [DEC-05](#9-ambiguities-and-design-decisions): uses a rolling three-month period ending at the report execution date, ranked by total purchase amount descending.)* |
| **FR-RPT-03** | `[Official]` `[Agreed Decision]` | **Top 3 Selling Books in a Category:** Generate a report listing the top three (3) selling books within a selected valid category. *(Agreed project decision per [DEC-04](#9-ambiguities-and-design-decisions): uses all-time sales data ranked by total copies sold descending, then ISBN ascending for deterministic tie-breaking.)* |
| **FR-RPT-04** | `[Official]` `[Agreed Decision]` | **Publisher Order Count for a Book:** Generate a report displaying the total number of times a specific book (identified by ISBN) has been ordered from its publisher. *(Agreed project decision per [DEC-06](#9-ambiguities-and-design-decisions): counts all publisher orders for the selected book, including both `Pending` and `Confirmed` orders.)* |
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
| **BR-02** | `[Official]` `[Agreed Decision]` | **Authorship & Publisher Cardinality:** Every book must have at least one author (one or more) and must be associated with a publisher having a name, address, and telephone number(s). *(Agreed project decision per [DEC-09](#9-ambiguities-and-design-decisions): every publisher must have at least one telephone number (`1..*`) in any committed final database state; temporary intermediate states may occur within a transaction or edit, but a committed state must not leave a publisher without a phone number.)* |
| **BR-03** | `[Official]` | **Non-Negative Stock:** A book's stock quantity must always be greater than or equal to zero (`stock >= 0`). Any operation that would produce negative stock must be rejected. |
| **BR-04** | `[Proposed]` | **Non-Negative Threshold & Positive Pricing:** A book's minimum stock threshold must be `>= 0`, its selling price must be `> 0`, and any cart or order item quantity must be a positive integer (`>= 1`). |
| **BR-05** | `[Official]` `[Agreed Decision]` | **Automatic Replenishment Trigger:** When a book's stock drops below its minimum threshold, a publisher replenishment order is automatically created for a fixed reorder quantity. *(Agreed project decisions per [DEC-01](#9-ambiguities-and-design-decisions), [DEC-02](#9-ambiguities-and-design-decisions), and [DEC-03](#9-ambiguities-and-design-decisions): the fixed reorder quantity is **10 copies**; an order is created on stock updates only when `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock`. No order is created when stock becomes exactly equal to `minimum_stock`, when stock decreases while already at or below `minimum_stock`, or when a new book is inserted with initial stock below `minimum_stock`.)* |
| **BR-06** | `[Official]` `[Proposed]` | **Single-Confirmation Replenishment:** Confirming a publisher replenishment order transitions its status from `Pending` to `Confirmed` and increases the book's stock by the ordered quantity exactly once. Already-confirmed orders cannot be confirmed again. |
| **BR-07** | `[Official]` `[Proposed]` | **All-or-Nothing Checkout:** A customer checkout succeeds only if the cart is non-empty, payment validation passes, and every book in the cart has sufficient stock (`available_stock >= requested_quantity`). If any check fails, no stock is deducted and no order is created. |
| **BR-08** | `[Proposed]` | **Immutable Historical Order Prices:** When an order is placed, the unit selling price of each book at that moment is permanently recorded on the order item. Later edits to a book's catalog price must never modify past order prices or historical revenue reports. |
| **BR-09** | `[Official]` `[Agreed Decision]` | **Cart Cleared on Logout:** A customer's shopping cart is ephemeral across sessions and must be cleared immediately upon explicit customer logout. *(Agreed project decision per [DEC-10](#9-ambiguities-and-design-decisions): session-expiration cart clearing is not a mandatory requirement.)* |
| **BR-10** | `[Proposed]` `[Agreed Decision]` | **Strict Authorization Boundaries:** Only Admins may add/edit books, modify stock, confirm publisher orders, or run administrative reports. Customers may only view/edit their own profile, manage their own cart, check out their own cart, and view their own order history. *(Agreed project decision per [DEC-08](#9-ambiguities-and-design-decisions): unauthenticated visitors may browse and search books, public signup creates `Customer` accounts only, Admin accounts are provisioned administratively, and authentication is required for any customer-specific or Admin operation.)* |
| **BR-11** | `[Agreed Decision]` | **Mock Payment Validation & No Card Storage:** Credit card validation at checkout is strictly mock/test-based (Luhn algorithm + `MM/YY` non-expired check; no real payment gateway). Full credit card numbers, `card_last4`, and CVV values must never be stored; only the payment outcome/status is persisted (`DEC-07`). |
| **BR-12** | `[Official]` | **External Publishers:** Publishers are external entities and do not hold user accounts or login credentials in the system. |

---

## 6. Data Requirements

> **Note:** This section defines conceptual entities, attributes, and relationships for requirements analysis only. Physical database tables, column types, and SQL definitions will be designed in Phase 2.

### 6.1 Conceptual Entities and Attributes

1. **User (Admin / Customer)**
   - Unique identifier, username (unique), password hash, role (`Admin` or `Customer`).
   - Customer profile attributes `[Official]`: first name, last name, email address (unique `[Proposed]`), phone number, shipping address *(required for `Customer`, optional for `Admin` `[Agreed Decision]`)*.
2. **Publisher & Publisher Phone**
   - Unique identifier, publisher name `[Official]`, address `[Official]`, and one or more telephone numbers `[Official]` modeled via a separate `PUBLISHER_PHONE` entity (`1..*` in any committed final database state `[Agreed Decision]`).
3. **Author**
   - Unique identifier, author name `[Official]`.
4. **Book**
   - ISBN (unique natural identifier) `[Official]`, title `[Official]`, publication year `[Official]`, selling price `[Official]`, category (`Science`, `Art`, `Religion`, `History`, `Geography`) `[Official]`, current stock quantity `[Official]`, minimum stock threshold `[Official]`, associated Publisher `[Official]`.
5. **Shopping Cart & Cart Item**
   - Associated Customer `[Official]`, list of Cart Items where each item references a Book (ISBN) and a positive quantity `[Official]`.
   - Derived display values: unit selling price (from current Book catalog), line subtotal (`quantity * current_unit_price`), and total cart price `[Official]`.
6. **Customer Order & Order Item**
   - **Customer Order:** unique order number `[Official]`, associated Customer `[Official]`, order date/timestamp `[Official]`, total order price `[Official]`, minimal mock payment validation outcome/status only (never full card number, `card_last4`, or CVV) `[Agreed Decision]`.
   - **Order Item:** associated Customer Order, Book (ISBN) `[Official]`, quantity purchased `[Official]`, historical unit selling price captured at checkout `[Proposed]`.
7. **Publisher Replenishment Order**
   - Unique order ID `[Official]`, associated Book (ISBN) `[Official]`, associated Publisher (snapshotted from the book at order creation time for historical accuracy) `[Official]` `[Agreed Decision]`, ordered quantity (fixed reorder quantity `[Official]`; agreed at 10 copies `[Agreed Decision]`), order date/timestamp `[Official]`, status (`Pending` or `Confirmed`) `[Official]`, confirmation date/timestamp `[Proposed]`, optional confirming Admin user reference `[Proposed]` *(proposed enhancement, not an official requirement)*.

### 6.2 Key Conceptual Relationships

- **Publisher — Book (`1 : N`):** Each book is published by one publisher; a publisher can publish many books.
- **Publisher — Publisher Phone (`1 : N`, `1..*`) `[Agreed Decision]`:** Each publisher must have one or more telephone numbers in any committed final database state (temporary intermediate states may occur within a transaction/edit).
- **Book — Author (`M : N`):** Each book has **one or more** authors; an author may write multiple books.
- **Customer — Shopping Cart (`1 : 1` active cart):** Each customer has at most one active shopping cart, containing zero or more distinct books as cart items.
- **Customer — Customer Order (`1 : N`):** A customer can place many orders; each order belongs to exactly one customer.
- **Customer Order — Book (via Order Item, `M : N`):** Each order contains one or more books with quantities and historical unit prices.
- **Book — Publisher Replenishment Order (`1 : N`):** A book can have zero or more replenishment orders over time; each replenishment order is for one specific book.
- **Publisher — Publisher Replenishment Order (`1 : N`) `[Agreed Decision]`:** Each replenishment order snapshots the publisher that received it, preserving historical accuracy even if the book's publisher is later changed.

---

## 7. Main System Workflows

### 7.1 Customer Registration, Login, and Profile Management
1. **Registration:** Unauthenticated user submits username, password, first name, last name, email, phone, and shipping address. System validates uniqueness and required fields, hashes the password, creates a `Customer` account (public signup creates `Customer` accounts only; Admin accounts are provisioned administratively per `DEC-08`), and confirms registration.
2. **Login:** Registered user submits credentials. System verifies username and password hash and establishes an authenticated session scoped to their role (`Admin` or `Customer`).
3. **Profile Update:** Authenticated customer edits personal details and/or password. System validates inputs, re-hashes the password if changed, and saves updates strictly to the authenticated customer's own record.

### 7.2 Book Search and Shopping Cart Management
1. **Search:** Unauthenticated Visitor `[Agreed Decision]`, Customer, or Admin enters one or more search criteria (ISBN, title, category, author, publisher). System returns matching books with current availability and pricing.
2. **Add to Cart:** Authenticated Customer selects a book and quantity. System verifies authentication, confirms the book exists and quantity is positive (and optionally checks against current stock), then adds or increments the item in the customer's cart.
3. **View Cart:** Authenticated Customer views all cart items with individual unit prices, line subtotals, and the overall total price.
4. **Remove from Cart:** Authenticated Customer removes an item from the cart; totals recalculate immediately.

### 7.3 Atomic Customer Checkout and Automatic Replenishment
1. Customer opens checkout and enters a credit card number and expiry date.
2. System initiates an atomic transaction:
   - Verifies the cart is not empty.
   - Runs mock/test validation on the credit card number using the **Luhn algorithm** and validates the expiry date in **`MM/YY`** format, rejecting expired cards (no real payment gateway; never stores full card number, `card_last4`, or CVV—persists only the payment outcome/status per `DEC-07`).
   - Locks/checks stock for every book in the cart to confirm `available_stock >= requested_quantity`.
   - If any validation fails, the entire transaction rolls back and returns a clear error; stock and cart remain unchanged.
   - Deducts each item's quantity from the corresponding book's stock.
   - If any book's stock update satisfies `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock` (per [BR-05](#5-business-rules), [DEC-01](#9-ambiguities-and-design-decisions), and [DEC-02](#9-ambiguities-and-design-decisions)), the system automatically inserts a `Pending` publisher replenishment order for that book with the agreed fixed reorder quantity of **10 copies**.
   - Creates the completed Customer Order and Order Items, recording the current selling price of each book as its historical price and computing the total order price.
   - Clears the customer's shopping cart.
3. Transaction commits, and the customer receives their order number and confirmation.

### 7.4 Customer Logout
1. Authenticated customer clicks Logout.
2. System clears all items in the customer's current shopping cart.
3. System terminates the customer's authenticated session.

### 7.5 Admin Book Creation and Stock Modification
1. **Add Book:** Admin submits book details (ISBN, title, author(s), publisher details, publication year, selling price, valid category, initial stock, and minimum stock threshold). System validates all constraints and saves the book. Per [DEC-03](#9-ambiguities-and-design-decisions) `[Agreed Decision]`, inserting a new book does **not** automatically create a publisher replenishment order, even if initial stock is below `minimum_stock`.
2. **Modify Book / Stock:** Admin updates book metadata or adjusts stock quantity.
   - If the resulting stock would be `< 0`, the system rejects the update (`BR-03`).
   - If a valid stock update satisfies `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock`, the system automatically creates a `Pending` publisher replenishment order with the agreed fixed reorder quantity of **10 copies** (`BR-05`, `DEC-01`, `DEC-02`). No order is created if stock becomes equal to `minimum_stock` or decreases while already at or below `minimum_stock`.

### 7.6 Admin Publisher Order Confirmation
1. Admin views the list of pending publisher replenishment orders (`FR-RPT-05`).
2. Admin selects a `Pending` order and clicks Confirm.
3. Within an atomic transaction, the system verifies the order's current status is `Pending`.
   - If already `Confirmed`, the system rejects the request and makes no stock change (`BR-06`).
   - If `Pending`, the system updates the order status to `Confirmed` (recording confirmation time, and optionally the confirming Admin user `[Proposed]`) and increases the book's stock by the order's quantity.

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
- Credit card number must pass Luhn validation and expiry date (`MM/YY`) must not be in the past at the moment of checkout `[Agreed Decision]`.

### 8.2 Uniqueness and Entity Integrity
- Every book is uniquely identified by its ISBN.
- Every user account has a unique username (and unique email address `[Proposed]`).
- Every customer order has a unique order number; every publisher replenishment order has a unique order ID.
- A single customer's shopping cart may not contain duplicate rows for the same ISBN (adding the same book again increments quantity instead) `[Proposed]`.

### 8.3 Referential Integrity
- Every book must reference an existing publisher and have at least one associated author.
- Every publisher must have at least one telephone number in any committed final database state (temporary intermediate states may occur during a transaction or edit) `[Agreed Decision]`.
- Every cart item, customer order item, and publisher replenishment order must reference an existing book.
- Every cart and customer order must reference an existing customer.
- Books referenced by completed customer orders (`ORDER_ITEM`) or publisher replenishment orders (`PUBLISHER_ORDER`) must be protected from deletion (`RESTRICT`) to preserve historical orders and reporting `[Agreed Decision]`.
- Publishers referenced by `BOOK` or `PUBLISHER_ORDER` must be protected from deletion (`RESTRICT`) to preserve catalog integrity and historical publisher-order records `[Agreed Decision]`.

### 8.4 Transactional and Concurrency Integrity
- **Atomic Checkout:** All stock checks, stock deductions, automatic replenishment order insertions, order/item creation, and cart clearing happen in one atomic transaction.
- **Prevent Overselling:** Concurrent checkouts for the same book must serialize stock checks/deductions (e.g., row-level locking in PostgreSQL) so stock never drops below zero.
- **Idempotent/Guarded Order Confirmation:** Concurrent attempts by Admins to confirm the same `Pending` publisher order must allow at most one confirmation to succeed and increment stock.

### 8.5 Security and Authorization Integrity
- Customers must be blocked (HTTP 403 / authorization error) from all Admin endpoints, stock management actions, publisher order confirmations, and administrative reports.
- Customers must be blocked from viewing or modifying another customer's profile, shopping cart, or order history (ownership verified against the authenticated session user, never trusting client-supplied customer IDs alone).
- Full credit card numbers, `card_last4`, and CVV values must never be stored in the database or logs; only minimal payment validation outcome/status is persisted (`DEC-07`).

---

## 9. Ambiguities and Design Decisions

The following items are either unspecified or ambiguous in the official assignment. Items marked **`[Agreed Decision]`** have been finalized by the project team (and are distinct from official assignment requirements). Items marked **`[Proposed]`** remain unresolved proposals pending final confirmation.

| ID | Topic | Status | Ambiguity / Issue | Agreed Decision / Proposal |
| :--- | :--- | :--- | :--- | :--- |
| **DEC-01** | **Fixed Reorder Quantity** | `[Agreed Decision]` | The assignment mandates using a "fixed reorder quantity" for automatic publisher orders, but does **not** specify the exact number. | **Agreed:** Use a fixed reorder quantity of **10 copies** per automatically generated publisher replenishment order. |
| **DEC-02** | **Threshold-Crossing Condition & Repeated Drops** | `[Agreed Decision]` | Two related ambiguities exist: **(1) Boundary:** Does replenishment trigger strictly when stock drops below the threshold or also when it equals the threshold? **(2) Repeated drops:** Should another order be created if stock decreases while already at or below the threshold? | **Agreed:** Create a publisher order on stock updates **only** when `OLD.stock_quantity > minimum_stock` AND `NEW.stock_quantity < minimum_stock`. No order is created when stock becomes exactly equal to `minimum_stock` or when it decreases while already at or below `minimum_stock`. |
| **DEC-03** | **Initial Stock Below Threshold on Book Creation** | `[Agreed Decision]` | If an Admin adds a brand-new book with initial `stock < threshold`, should a publisher replenishment order be created immediately? | **Agreed:** Do **not** automatically create a publisher order when a new book is inserted, even if its initial stock is below `minimum_stock`. Automatic replenishment is triggered by qualifying stock updates only. |
| **DEC-04** | **Report 3 Ranking Metric & Tie-Breaking** | `[Agreed Decision]` | "Top three selling books in a selected category" does not specify whether ranking is by **total units sold** or **total sales revenue**, whether a time window applies, or how ties are broken. | **Agreed:** Use **all-time sales data**, ranked by **total copies sold descending**, then **ISBN ascending** for deterministic tie-breaking. |
| **DEC-05** | **Report 2 ("Last Three Months") Window** | `[Agreed Decision]` | "Last three months" could mean a rolling 3-month interval ending at execution time or the last 3 completed calendar months. | **Agreed:** Use a **rolling three-month period** ending at the report execution date, ranked by total purchase amount in descending order. |
| **DEC-06** | **Report 4 ("Number of Times Ordered from Publisher")** | `[Agreed Decision]` | Does "number of times a specific book was ordered from its publisher" count all replenishment orders (`Pending` + `Confirmed`) or only `Confirmed` orders? | **Agreed:** Count **all** publisher orders for the selected book, including both `Pending` and `Confirmed` orders. |
| **DEC-07** | **Mock Credit Card Validation & Storage** | `[Agreed Decision]` | The assignment requires checkout with credit card number and expiry date without specifying validation rules or storage. | **Agreed:** Validate card numbers using the **Luhn algorithm** and expiry dates in **`MM/YY`** format (rejecting expired cards). Mock validation only—no real payment gateway. **Never** store full card numbers, `card_last4`, or CVV; persist only the payment outcome/status. |
| **DEC-08** | **Guest Search & Admin Provisioning** | `[Agreed Decision]` | The assignment states "Login for registered users only" and lists search under both Admin and Customer. It does not specify whether guests can search before logging in, nor how Admins are created. | **Agreed:** Allow **unauthenticated visitors** to search and browse books; require authentication for customer-specific operations (cart management, checkout, profile management, order history) and all Admin operations. Public signup creates `Customer` accounts only; `Admin` accounts are provisioned administratively. |
| **DEC-09** | **Multiple Publisher Telephone Numbers** | `[Agreed Decision]` | The assignment states publishers have "telephone numbers" (plural). | **Agreed:** Model publisher telephone numbers as a separate `PUBLISHER_PHONE` entity (`1..*`). Every publisher must have at least one phone number in any committed final database state (temporary intermediate states may be allowed during a transaction/edit). |
| **DEC-10** | **Cart Clearing on Session Timeout** | `[Agreed Decision]` | The assignment explicitly requires clearing the cart on logout, but does not mention automatic session expiration. | **Agreed:** Clear cart items on **explicit customer logout** (`FR-AUTH-04`). Do not introduce session-expiration cart clearing as a mandatory requirement. |
| **DEC-11** | **Historical Book & Publisher Deletion Protection** | `[Agreed Decision]` | Deleting books or publishers referenced by historical orders would corrupt order history and reports. | **Agreed:** Use `RESTRICT` referential behavior to prevent deleting any `BOOK` referenced by `ORDER_ITEM` or `PUBLISHER_ORDER`, and prevent deleting any `PUBLISHER` referenced by `BOOK` or `PUBLISHER_ORDER`. |
| **DEC-12** | **Publisher Order Confirmation Audit (`confirmed_by`)** | `[Proposed]` | Optional auditability of which Admin confirmed a replenishment order. | **Proposed enhancement (not an official requirement):** Optionally store a nullable `confirmed_by` Admin user reference on `PUBLISHER_ORDER` when confirmed. |

---

## 10. Acceptance Criteria / Test Scenarios

Each scenario below defines observable pass/fail criteria mapped to the functional requirements and business rules.

| Scenario ID | Covers | Preconditions | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **AT-01** | `FR-BOOK-01`, `FR-BOOK-02`, `BR-01`, `BR-02` | Logged in as Admin. | Add a book with valid ISBN, title, 2 authors, publisher (name, address, 2 phone numbers), year, price, category `Science`, stock `20`, threshold `5`. Then attempt to add a book with category `Fiction`. | First book is saved with both authors and publisher info. Second book is rejected due to invalid category. |
| **AT-02** | `FR-BOOK-03`, `FR-BOOK-04`, `BR-03` | Logged in as Admin; Book A has stock `5`. | Attempt to update Book A's stock to `-1` (or reduce by `6`). | Update is rejected with a clear error; Book A's stock remains `5`. |
| **AT-03** | `FR-INV-01`, `FR-INV-02`, `BR-05`, `DEC-01`, `DEC-02`, `DEC-03` | Fixed reorder quantity is `10`. Book A has stock `12`, threshold `10`; Book B has stock `12`, threshold `10`. | (a) Insert new Book C with initial stock `5` and threshold `10`. (b) Update Book A stock from `12` to `10` (equal to threshold), then from `10` to `9` (`OLD == threshold`). (c) Update Book B stock from `12` to `9` (`OLD > threshold AND NEW < threshold`). (d) Update Book B stock from `9` to `7` (already below threshold). | (a) No replenishment order created on insert. (b) No replenishment order created on `12 -> 10` or `10 -> 9`. (c) Exactly one `Pending` publisher order is automatically created for Book B with quantity `10`. (d) No second duplicate order is created. |
| **AT-04** | `FR-INV-03`, `FR-INV-04`, `BR-06`, `DEC-01` | Pending publisher order `P1` exists for Book B (stock `9`, ordered quantity `10`). | Logged in as Admin: (a) Confirm `P1`. (b) Attempt to confirm `P1` a second time. | (a) `P1` transitions to `Confirmed` and Book B's stock becomes `19`. (b) Second confirmation is rejected and Book B's stock remains `19`. |
| **AT-05** | `FR-AUTH-01`, `FR-AUTH-02`, `FR-AUTH-03` | No account exists for `alice`. | (a) Attempt login as `alice`. (b) Register `alice` with all required fields. (c) Log in as `alice`. (d) Update shipping address and password; log out and log in with new password. | (a) Login rejected. (b) Registration succeeds. (c) Login succeeds. (d) Profile updated; old password fails and new password succeeds. |
| **AT-06** | `FR-SRCH-01`, `DEC-08` | Books exist across multiple categories, authors, and publishers. | (a) Search as an unauthenticated visitor (guest), as Customer, and as Admin by: ISBN, title, category, author, and publisher. (b) As an unauthenticated visitor, attempt to add a book to cart, check out, or view order history. | (a) Each criterion accurately returns all matching books and excludes non-matching books for all three user states. (b) Customer-specific actions are denied until the visitor authenticates. |
| **AT-07** | `FR-CART-01`, `FR-CART-02`, `FR-CART-03`, `FR-CART-04`, `BR-09` | Logged in as Customer `alice`. | Add 2 copies of Book A (\$20) and 1 copy of Book B (\$15). View cart. Remove Book B. View cart. Log out and log back in. | Cart shows individual prices and total (\$55), then updates to \$40 after removal. After logout and re-login, cart is empty. |
| **AT-08** | `FR-CHK-01`, `FR-CHK-02`, `FR-CHK-03`, `FR-CHK-04`, `BR-07`, `BR-11`, `DEC-07` | Customer `alice` has Book A (qty 2, stock 5) and Book B (qty 3, stock 2) in cart. | (a) Attempt checkout with a Luhn-valid test card. (b) Adjust Book B qty to 2; attempt checkout with a Luhn-invalid card and then with an expired `MM/YY` date. (c) Retry with a Luhn-valid test card and future `MM/YY` expiry date. | (a) Checkout fails atomically due to insufficient stock for Book B; Book A's stock remains `5` and no order is created. (b) Checkout fails on invalid Luhn or expired `MM/YY`; stock unchanged. (c) Checkout succeeds; Book A stock becomes `3`, Book B stock becomes `0`, order is created, cart is cleared, and only payment outcome/status is stored (no full card number, `card_last4`, or CVV). |
| **AT-09** | `FR-ORD-01`, `FR-ORD-02`, `BR-08` | Customer `alice` completed an order containing Book A at \$20. | Admin updates Book A's selling price to \$30. `alice` views her order history. | `alice`'s past order still displays Book A's historical unit price of \$20 and the original order total. |
| **AT-10** | `FR-AUTH-05`, `BR-10` | Logged in as Customer `alice`; Customer `bob` has existing orders. | Attempt to: (a) access Admin book-creation endpoint, (b) confirm a publisher order, (c) run Admin reports, (d) view `bob`'s order history or edit `bob`'s profile. | All four attempts are denied with an authorization error. |
| **AT-11** | `FR-RPT-01` – `FR-RPT-05`, `DEC-04`, `DEC-05`, `DEC-06` | Seeded dataset with known orders across dates/categories/customers and pending/confirmed publisher orders. | Logged in as Admin, run all 5 reports. | (1) Exact total books sold and revenue for date range; (2) Top 5 customers over rolling 3-month period ending at execution date, ranked by total purchase amount descending; (3) Top 3 selling books in selected category across all-time sales ranked by total copies sold descending, then ISBN ascending; (4) Exact count of all publisher orders (`Pending` + `Confirmed`) for chosen ISBN; (5) All and only `Pending` publisher orders with order ID, ISBN, quantity, and date. |
