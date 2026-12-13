-- Non-destructive migration for existing databases: adds nullable cover_image_url to books
BEGIN;

ALTER TABLE books
    ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_books_cover_image_url_not_blank'
    ) THEN
        ALTER TABLE books
            ADD CONSTRAINT chk_books_cover_image_url_not_blank
            CHECK (cover_image_url IS NULL OR length(btrim(cover_image_url)) > 0);
    END IF;
END;
$$;

COMMIT;
