-- Online Bookstore / Order Processing System - Search, Cart, History & Report Queries

BEGIN;

-- Multi-criteria book search (ISBN, title, category, author, publisher)
DROP FUNCTION IF EXISTS search_books(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR);

CREATE OR REPLACE FUNCTION search_books(
    p_isbn      VARCHAR DEFAULT NULL,
    p_title     VARCHAR DEFAULT NULL,
    p_category  VARCHAR DEFAULT NULL,
    p_author    VARCHAR DEFAULT NULL,
    p_publisher VARCHAR DEFAULT NULL
)
RETURNS TABLE (
    isbn             VARCHAR(13),
    title            VARCHAR(255),
    category         VARCHAR(20),
    publication_year SMALLINT,
    selling_price    NUMERIC(10, 2),
    stock_quantity   INTEGER,
    minimum_stock    INTEGER,
    cover_image_url  TEXT,
    description      TEXT,
    publisher_name   VARCHAR(200),
    authors          TEXT
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        b.isbn,
        b.title,
        b.category,
        b.publication_year,
        b.selling_price,
        b.stock_quantity,
        b.minimum_stock,
        b.cover_image_url,
        b.description,
        p.name AS publisher_name,
        STRING_AGG(a.name, ', ' ORDER BY a.name) AS authors
    FROM books b
    JOIN publishers p ON p.publisher_id = b.publisher_id
    LEFT JOIN book_authors ba ON ba.isbn = b.isbn
    LEFT JOIN authors a ON a.author_id = ba.author_id
    WHERE (p_isbn IS NULL OR b.isbn = p_isbn)
      AND (p_title IS NULL OR b.title ILIKE '%' || p_title || '%')
      AND (p_category IS NULL OR b.category = p_category)
      AND (p_publisher IS NULL OR p.name ILIKE '%' || p_publisher || '%')
      AND (
          p_author IS NULL
          OR EXISTS (
              SELECT 1
              FROM book_authors ba2
              JOIN authors a2 ON a2.author_id = ba2.author_id
              WHERE ba2.isbn = b.isbn
                AND a2.name ILIKE '%' || p_author || '%'
          )
      )
    GROUP BY
        b.isbn, b.title, b.category, b.publication_year,
        b.selling_price, b.stock_quantity, b.minimum_stock, b.cover_image_url, b.description, p.name
    ORDER BY b.title ASC, b.isbn ASC;
$$;

-- Customer active cart view with live unit prices, line totals, and overall cart total
CREATE OR REPLACE FUNCTION get_cart_items(p_user_id INTEGER)
RETURNS TABLE (
    isbn       VARCHAR(13),
    title      VARCHAR(255),
    quantity   INTEGER,
    unit_price NUMERIC(10, 2),
    line_total NUMERIC(12, 2),
    cart_total NUMERIC(12, 2)
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        b.isbn,
        b.title,
        ci.quantity,
        b.selling_price AS unit_price,
        (ci.quantity * b.selling_price)::NUMERIC(12, 2) AS line_total,
        SUM(ci.quantity * b.selling_price) OVER ()::NUMERIC(12, 2) AS cart_total
    FROM carts c
    JOIN cart_items ci ON ci.cart_id = c.cart_id
    JOIN books b ON b.isbn = ci.isbn
    WHERE c.user_id = p_user_id
    ORDER BY b.title ASC, b.isbn ASC;
$$;

-- Customer order history preserving historical unit_price and order total
CREATE OR REPLACE FUNCTION get_customer_order_history(p_user_id INTEGER)
RETURNS TABLE (
    order_id       INTEGER,
    order_date     TIMESTAMPTZ,
    total_price    NUMERIC(12, 2),
    payment_status VARCHAR(20),
    isbn           VARCHAR(13),
    title          VARCHAR(255),
    quantity       INTEGER,
    unit_price     NUMERIC(10, 2),
    line_total     NUMERIC(12, 2)
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        co.order_id,
        co.order_date,
        co.total_price,
        co.payment_status,
        oi.isbn,
        b.title,
        oi.quantity,
        oi.unit_price,
        (oi.quantity * oi.unit_price)::NUMERIC(12, 2) AS line_total
    FROM customer_orders co
    JOIN order_items oi ON oi.order_id = co.order_id
    JOIN books b ON b.isbn = oi.isbn
    WHERE co.user_id = p_user_id
    ORDER BY co.order_date DESC, co.order_id DESC, oi.isbn ASC;
$$;

-- Report 1: Total books sold and total sales amount within a date range
CREATE OR REPLACE FUNCTION report_sales_by_date_range(
    p_start_date TIMESTAMPTZ,
    p_end_date   TIMESTAMPTZ
)
RETURNS TABLE (
    total_books_sold   BIGINT,
    total_sales_amount NUMERIC(12, 2)
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        COALESCE(SUM(oi.quantity), 0)::BIGINT AS total_books_sold,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::NUMERIC(12, 2) AS total_sales_amount
    FROM customer_orders co
    JOIN order_items oi ON oi.order_id = co.order_id
    WHERE co.order_date >= p_start_date
      AND co.order_date <= p_end_date;
$$;

-- Report 2: Top 5 customers by purchase amount in the rolling last 3 months
CREATE OR REPLACE FUNCTION report_top_customers_last_3_months()
RETURNS TABLE (
    user_id               INTEGER,
    username              VARCHAR(50),
    first_name            VARCHAR(100),
    last_name             VARCHAR(100),
    email                 VARCHAR(255),
    order_count           BIGINT,
    total_purchase_amount NUMERIC(12, 2)
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        u.user_id,
        u.username,
        u.first_name,
        u.last_name,
        u.email,
        COUNT(co.order_id)::BIGINT AS order_count,
        SUM(co.total_price)::NUMERIC(12, 2) AS total_purchase_amount
    FROM users u
    JOIN customer_orders co ON co.user_id = u.user_id
    WHERE co.order_date >= (CURRENT_TIMESTAMP - INTERVAL '3 months')
      AND co.order_date <= CURRENT_TIMESTAMP
    GROUP BY u.user_id, u.username, u.first_name, u.last_name, u.email
    ORDER BY total_purchase_amount DESC, u.user_id ASC
    LIMIT 5;
$$;

-- Report 3: Top 3 selling books in a selected category (all-time, copies sold DESC, ISBN ASC)
CREATE OR REPLACE FUNCTION report_top_books_by_category(p_category VARCHAR)
RETURNS TABLE (
    isbn               VARCHAR(13),
    title              VARCHAR(255),
    category           VARCHAR(20),
    total_copies_sold  BIGINT,
    total_sales_amount NUMERIC(12, 2)
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        b.isbn,
        b.title,
        b.category,
        SUM(oi.quantity)::BIGINT AS total_copies_sold,
        SUM(oi.quantity * oi.unit_price)::NUMERIC(12, 2) AS total_sales_amount
    FROM books b
    JOIN order_items oi ON oi.isbn = b.isbn
    WHERE b.category = p_category
    GROUP BY b.isbn, b.title, b.category
    ORDER BY total_copies_sold DESC, b.isbn ASC
    LIMIT 3;
$$;

-- Report 4: Number of times a specific book was ordered from its publisher (Pending + Confirmed)
CREATE OR REPLACE FUNCTION report_publisher_order_count(p_isbn VARCHAR)
RETURNS TABLE (
    isbn        VARCHAR(13),
    order_count BIGINT
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        p_isbn::VARCHAR(13) AS isbn,
        COUNT(*)::BIGINT AS order_count
    FROM publisher_orders po
    WHERE po.isbn = p_isbn;
$$;

-- Report 5: Pending publisher orders (order ID, ISBN, quantity, date)
CREATE OR REPLACE FUNCTION report_pending_publisher_orders()
RETURNS TABLE (
    publisher_order_id INTEGER,
    isbn               VARCHAR(13),
    quantity           INTEGER,
    order_date         TIMESTAMPTZ
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        po.publisher_order_id,
        po.isbn,
        po.quantity,
        po.order_date
    FROM publisher_orders po
    WHERE po.status = 'Pending'
    ORDER BY po.order_date ASC, po.publisher_order_id ASC;
$$;

COMMIT;
