-- Idempotent migration adding homepage merchandising support:
-- 1) books.is_featured and books.created_at
-- 2) book_offers table for time-bounded book discounts and limited-time offers

BEGIN;

ALTER TABLE books
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE books
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE IF NOT EXISTS book_offers (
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

CREATE INDEX IF NOT EXISTS idx_books_featured ON books (is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_books_created_at ON books (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_book_offers_isbn_dates ON book_offers (isbn, starts_at, ends_at);

COMMIT;
