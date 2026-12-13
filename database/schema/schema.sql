-- Online Bookstore / Order Processing System - PostgreSQL Schema

BEGIN;

CREATE TABLE users (
    user_id          INTEGER GENERATED ALWAYS AS IDENTITY,
    username         VARCHAR(50)  NOT NULL,
    password_hash    TEXT         NOT NULL,
    role             VARCHAR(20)  NOT NULL DEFAULT 'Customer',
    first_name       VARCHAR(100) NOT NULL,
    last_name        VARCHAR(100) NOT NULL,
    email            VARCHAR(255) NOT NULL,
    phone            VARCHAR(30),
    shipping_address TEXT,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_users PRIMARY KEY (user_id),
    CONSTRAINT uq_users_username UNIQUE (username),
    CONSTRAINT uq_users_email UNIQUE (email),

    CONSTRAINT chk_users_username_not_blank
        CHECK (length(btrim(username)) > 0),
    CONSTRAINT chk_users_password_hash_not_blank
        CHECK (length(password_hash) > 0),
    CONSTRAINT chk_users_role
        CHECK (role IN ('Admin', 'Customer')),
    CONSTRAINT chk_users_first_name_not_blank
        CHECK (length(btrim(first_name)) > 0),
    CONSTRAINT chk_users_last_name_not_blank
        CHECK (length(btrim(last_name)) > 0),
    CONSTRAINT chk_users_email_format
        CHECK (email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
    CONSTRAINT chk_users_phone_not_blank
        CHECK (phone IS NULL OR length(btrim(phone)) > 0),
    CONSTRAINT chk_users_shipping_address_not_blank
        CHECK (shipping_address IS NULL OR length(btrim(shipping_address)) > 0),

    -- phone and shipping_address are required for Customers, optional for Admins
    CONSTRAINT chk_users_customer_required_fields
        CHECK (
            role <> 'Customer'
            OR (
                phone IS NOT NULL AND length(btrim(phone)) > 0
                AND shipping_address IS NOT NULL AND length(btrim(shipping_address)) > 0
            )
        )
);

CREATE TABLE publishers (
    publisher_id INTEGER GENERATED ALWAYS AS IDENTITY,
    name         VARCHAR(200) NOT NULL,
    address      TEXT         NOT NULL,

    CONSTRAINT pk_publishers PRIMARY KEY (publisher_id),
    CONSTRAINT uq_publishers_name UNIQUE (name),
    CONSTRAINT chk_publishers_name_not_blank
        CHECK (length(btrim(name)) > 0),
    CONSTRAINT chk_publishers_address_not_blank
        CHECK (length(btrim(address)) > 0)
);

CREATE TABLE publisher_phones (
    publisher_id INTEGER     NOT NULL,
    phone_number VARCHAR(30) NOT NULL,

    CONSTRAINT pk_publisher_phones PRIMARY KEY (publisher_id, phone_number),
    CONSTRAINT fk_publisher_phones_publisher
        FOREIGN KEY (publisher_id)
        REFERENCES publishers (publisher_id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,
    CONSTRAINT chk_publisher_phones_not_blank
        CHECK (length(btrim(phone_number)) > 0)
);

CREATE TABLE authors (
    author_id INTEGER GENERATED ALWAYS AS IDENTITY,
    name      VARCHAR(200) NOT NULL,

    CONSTRAINT pk_authors PRIMARY KEY (author_id),
    CONSTRAINT chk_authors_name_not_blank
        CHECK (length(btrim(name)) > 0)
);

CREATE TABLE books (
    isbn             VARCHAR(13)    NOT NULL,
    title            VARCHAR(255)   NOT NULL,
    publisher_id     INTEGER        NOT NULL,
    publication_year SMALLINT       NOT NULL,
    selling_price    NUMERIC(10, 2) NOT NULL,
    category         VARCHAR(20)    NOT NULL,
    stock_quantity   INTEGER        NOT NULL DEFAULT 0,
    minimum_stock    INTEGER        NOT NULL DEFAULT 0,
    cover_image_url  TEXT,
    description      TEXT,
    is_featured      BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_books PRIMARY KEY (isbn),
    CONSTRAINT fk_books_publisher
        FOREIGN KEY (publisher_id)
        REFERENCES publishers (publisher_id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    -- Normalized ISBN-10 or ISBN-13 (no hyphens or spaces)
    CONSTRAINT chk_books_isbn_format
        CHECK (isbn ~ '^([0-9]{9}[0-9X]|(978|979)[0-9]{10})$'),
    CONSTRAINT chk_books_title_not_blank
        CHECK (length(btrim(title)) > 0),
    -- Upper bound (<= current year) is enforced in trigger/app since CURRENT_DATE is not immutable
    CONSTRAINT chk_books_publication_year
        CHECK (publication_year > 0),
    CONSTRAINT chk_books_selling_price_positive
        CHECK (selling_price > 0),
    CONSTRAINT chk_books_category
        CHECK (category IN ('Science', 'Art', 'Religion', 'History', 'Geography')),
    CONSTRAINT chk_books_stock_non_negative
        CHECK (stock_quantity >= 0),
    CONSTRAINT chk_books_minimum_stock_non_negative
        CHECK (minimum_stock >= 0),
    CONSTRAINT chk_books_cover_image_url_not_blank
        CHECK (cover_image_url IS NULL OR length(btrim(cover_image_url)) > 0),
    CONSTRAINT chk_books_description_not_blank
        CHECK (description IS NULL OR length(btrim(description)) > 0)
);

CREATE TABLE book_authors (
    isbn      VARCHAR(13) NOT NULL,
    author_id INTEGER     NOT NULL,

    CONSTRAINT pk_book_authors PRIMARY KEY (isbn, author_id),
    CONSTRAINT fk_book_authors_book
        FOREIGN KEY (isbn)
        REFERENCES books (isbn)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,
    CONSTRAINT fk_book_authors_author
        FOREIGN KEY (author_id)
        REFERENCES authors (author_id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
);

CREATE TABLE carts (
    cart_id    INTEGER GENERATED ALWAYS AS IDENTITY,
    user_id    INTEGER     NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_carts PRIMARY KEY (cart_id),
    CONSTRAINT uq_carts_user UNIQUE (user_id),
    CONSTRAINT fk_carts_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,
    CONSTRAINT chk_carts_timestamps
        CHECK (updated_at >= created_at)
);

CREATE TABLE cart_items (
    cart_id  INTEGER     NOT NULL,
    isbn     VARCHAR(13) NOT NULL,
    quantity INTEGER     NOT NULL,

    CONSTRAINT pk_cart_items PRIMARY KEY (cart_id, isbn),
    CONSTRAINT fk_cart_items_cart
        FOREIGN KEY (cart_id)
        REFERENCES carts (cart_id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,
    CONSTRAINT fk_cart_items_book
        FOREIGN KEY (isbn)
        REFERENCES books (isbn)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,
    CONSTRAINT chk_cart_items_quantity_positive
        CHECK (quantity >= 1)
);

CREATE TABLE customer_orders (
    order_id       INTEGER GENERATED ALWAYS AS IDENTITY,
    user_id        INTEGER        NOT NULL,
    order_date     TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_price    NUMERIC(12, 2) NOT NULL,
    payment_status VARCHAR(20)    NOT NULL DEFAULT 'Validated',

    CONSTRAINT pk_customer_orders PRIMARY KEY (order_id),
    CONSTRAINT fk_customer_orders_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT chk_customer_orders_total_price_positive
        CHECK (total_price > 0),
    -- Mock checkout only; full card numbers and CVV are never stored
    CONSTRAINT chk_customer_orders_payment_status
        CHECK (payment_status IN ('Validated'))
);

CREATE TABLE order_items (
    order_id   INTEGER        NOT NULL,
    isbn       VARCHAR(13)    NOT NULL,
    quantity   INTEGER        NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL,

    CONSTRAINT pk_order_items PRIMARY KEY (order_id, isbn),
    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id)
        REFERENCES customer_orders (order_id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT fk_order_items_book
        FOREIGN KEY (isbn)
        REFERENCES books (isbn)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT chk_order_items_quantity_positive
        CHECK (quantity >= 1),
    CONSTRAINT chk_order_items_unit_price_positive
        CHECK (unit_price > 0)
);

-- publisher_id snapshots the book's publisher at order time for historical accuracy
CREATE TABLE publisher_orders (
    publisher_order_id INTEGER GENERATED ALWAYS AS IDENTITY,
    isbn               VARCHAR(13) NOT NULL,
    publisher_id       INTEGER     NOT NULL,
    quantity           INTEGER     NOT NULL DEFAULT 10,
    order_date         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status             VARCHAR(20) NOT NULL DEFAULT 'Pending',
    confirmed_at       TIMESTAMPTZ,

    CONSTRAINT pk_publisher_orders PRIMARY KEY (publisher_order_id),
    CONSTRAINT fk_publisher_orders_book
        FOREIGN KEY (isbn)
        REFERENCES books (isbn)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT fk_publisher_orders_publisher
        FOREIGN KEY (publisher_id)
        REFERENCES publishers (publisher_id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT chk_publisher_orders_quantity_fixed
        CHECK (quantity = 10),
    CONSTRAINT chk_publisher_orders_status
        CHECK (status IN ('Pending', 'Confirmed')),
    CONSTRAINT chk_publisher_orders_confirmation_state
        CHECK (
            (status = 'Pending' AND confirmed_at IS NULL)
            OR (status = 'Confirmed' AND confirmed_at IS NOT NULL AND confirmed_at >= order_date)
        )
);

CREATE TABLE book_offers (
    offer_id         INTEGER GENERATED ALWAYS AS IDENTITY,
    isbn             VARCHAR(13)   NOT NULL,
    discount_percent NUMERIC(5, 2) NOT NULL,
    starts_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ends_at          TIMESTAMPTZ,
    is_limited_time  BOOLEAN       NOT NULL DEFAULT FALSE,
    label            VARCHAR(100),
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_book_offers PRIMARY KEY (offer_id),
    CONSTRAINT fk_book_offers_book
        FOREIGN KEY (isbn)
        REFERENCES books (isbn)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,
    CONSTRAINT chk_book_offers_discount_range
        CHECK (discount_percent > 0 AND discount_percent < 100),
    CONSTRAINT chk_book_offers_valid_window
        CHECK (ends_at IS NULL OR ends_at > starts_at),
    CONSTRAINT chk_book_offers_limited_requires_end
        CHECK (NOT is_limited_time OR ends_at IS NOT NULL),
    CONSTRAINT chk_book_offers_label_not_blank
        CHECK (label IS NULL OR length(btrim(label)) > 0)
);

-- Indexes
CREATE INDEX idx_books_title ON books (title);
CREATE INDEX idx_books_category ON books (category);
CREATE INDEX idx_books_publisher_id ON books (publisher_id);
CREATE INDEX idx_books_featured ON books (is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_books_created_at ON books (created_at DESC);
CREATE INDEX idx_book_offers_isbn_dates ON book_offers (isbn, starts_at, ends_at);

CREATE INDEX idx_authors_name ON authors (name);
CREATE INDEX idx_book_authors_author_id ON book_authors (author_id);

CREATE INDEX idx_customer_orders_user_order_date ON customer_orders (user_id, order_date);
CREATE INDEX idx_customer_orders_order_date ON customer_orders (order_date);

CREATE INDEX idx_order_items_isbn ON order_items (isbn);

CREATE INDEX idx_publisher_orders_isbn ON publisher_orders (isbn);
CREATE INDEX idx_publisher_orders_status_order_date ON publisher_orders (status, order_date);

COMMIT;
