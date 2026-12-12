-- Online Bookstore / Order Processing System - Publisher Order Confirmation Trigger

BEGIN;

CREATE OR REPLACE FUNCTION fn_confirm_publisher_order()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status = 'Confirmed' THEN
        RAISE EXCEPTION 'Publisher order % is already confirmed', OLD.publisher_order_id;
    END IF;

    IF OLD.status = 'Pending' AND NEW.status = 'Confirmed' THEN
        -- Set confirmation timestamp before row-level CHECK constraints run
        NEW.confirmed_at := CURRENT_TIMESTAMP;

        UPDATE books
        SET stock_quantity = stock_quantity + NEW.quantity
        WHERE isbn = NEW.isbn;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Book with ISBN % not found for publisher order %', NEW.isbn, NEW.publisher_order_id;
        END IF;
    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'Invalid status transition from % to % for publisher order %',
            OLD.status, NEW.status, OLD.publisher_order_id;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_publisher_orders_confirm ON publisher_orders;

CREATE TRIGGER trg_publisher_orders_confirm
BEFORE UPDATE OF status ON publisher_orders
FOR EACH ROW
EXECUTE FUNCTION fn_confirm_publisher_order();

COMMIT;
