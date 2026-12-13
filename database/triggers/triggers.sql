-- Online Bookstore / Order Processing System - PostgreSQL Triggers

BEGIN;

CREATE OR REPLACE FUNCTION fn_auto_create_publisher_order()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO publisher_orders (isbn, publisher_id, quantity, status)
    VALUES (NEW.isbn, NEW.publisher_id, 10, 'Pending');

    RETURN NEW;
END;
$$;

-- Fire only when stock_quantity crosses strictly from above minimum_stock to below it
DROP TRIGGER IF EXISTS trg_books_auto_replenish ON books;

CREATE TRIGGER trg_books_auto_replenish
AFTER UPDATE OF stock_quantity ON books
FOR EACH ROW
WHEN (
    OLD.stock_quantity > NEW.minimum_stock
    AND NEW.stock_quantity < NEW.minimum_stock
)
EXECUTE FUNCTION fn_auto_create_publisher_order();

COMMIT;
