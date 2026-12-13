-- Idempotent migration adding a nullable description (synopsis) column to books.

BEGIN;

ALTER TABLE books
    ADD COLUMN IF NOT EXISTS description TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_books_description_not_blank'
    ) THEN
        ALTER TABLE books
            ADD CONSTRAINT chk_books_description_not_blank
            CHECK (description IS NULL OR length(btrim(description)) > 0);
    END IF;
END
$$;

COMMIT;
