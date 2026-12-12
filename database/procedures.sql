-- Online Bookstore / Order Processing System - Procedures & Integrity Guards

BEGIN;

-- Ensure carts and customer_orders belong only to Customer accounts
CREATE OR REPLACE FUNCTION fn_require_customer_role()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_role VARCHAR(20);
BEGIN
    SELECT role INTO v_role
    FROM users
    WHERE user_id = NEW.user_id;

    IF v_role IS DISTINCT FROM 'Customer' THEN
        RAISE EXCEPTION 'User % must have role Customer (found: %)', NEW.user_id, COALESCE(v_role, 'NONE');
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_carts_require_customer ON carts;
CREATE TRIGGER trg_carts_require_customer
BEFORE INSERT OR UPDATE OF user_id ON carts
FOR EACH ROW
EXECUTE FUNCTION fn_require_customer_role();

DROP TRIGGER IF EXISTS trg_customer_orders_require_customer ON customer_orders;
CREATE TRIGGER trg_customer_orders_require_customer
BEFORE INSERT OR UPDATE OF user_id ON customer_orders
FOR EACH ROW
EXECUTE FUNCTION fn_require_customer_role();

-- Enforce publication_year <= current year (CURRENT_DATE is not immutable for CHECK)
CREATE OR REPLACE FUNCTION fn_check_book_publication_year()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.publication_year > EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT THEN
        RAISE EXCEPTION 'Publication year % cannot be in the future', NEW.publication_year;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_books_check_publication_year ON books;
CREATE TRIGGER trg_books_check_publication_year
BEFORE INSERT OR UPDATE OF publication_year ON books
FOR EACH ROW
EXECUTE FUNCTION fn_check_book_publication_year();

-- Atomic customer checkout: locks books in deterministic order, validates stock,
-- deducts inventory (firing auto-replenishment if threshold is crossed),
-- snapshots historical prices, records the order, and clears the cart.
CREATE OR REPLACE FUNCTION checkout_cart(p_user_id INTEGER)
RETURNS TABLE (
    order_id       INTEGER,
    order_date     TIMESTAMPTZ,
    total_price    NUMERIC(12, 2),
    payment_status VARCHAR(20)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_role        VARCHAR(20);
    v_cart_id     INTEGER;
    v_item_count  INTEGER;
    v_total_price NUMERIC(12, 2);
    v_order_id    INTEGER;
    v_order_date  TIMESTAMPTZ;
    v_pay_status  VARCHAR(20);
    v_rec         RECORD;
BEGIN
    SELECT role INTO v_role
    FROM users
    WHERE user_id = p_user_id;

    IF v_role IS NULL THEN
        RAISE EXCEPTION 'User % not found', p_user_id;
    END IF;

    IF v_role <> 'Customer' THEN
        RAISE EXCEPTION 'Only Customer accounts can check out';
    END IF;

    SELECT c.cart_id INTO v_cart_id
    FROM carts c
    WHERE c.user_id = p_user_id
    FOR UPDATE;

    IF v_cart_id IS NULL THEN
        RAISE EXCEPTION 'Shopping cart is empty';
    END IF;

    SELECT COUNT(*) INTO v_item_count
    FROM cart_items
    WHERE cart_id = v_cart_id;

    IF v_item_count = 0 THEN
        RAISE EXCEPTION 'Shopping cart is empty';
    END IF;

    -- Lock referenced books in ISBN order to prevent deadlocks and overselling
    v_total_price := 0;
    FOR v_rec IN
        SELECT ci.isbn, ci.quantity, b.stock_quantity, b.selling_price
        FROM cart_items ci
        JOIN books b ON b.isbn = ci.isbn
        WHERE ci.cart_id = v_cart_id
        ORDER BY ci.isbn
        FOR UPDATE OF b
    LOOP
        IF v_rec.stock_quantity < v_rec.quantity THEN
            RAISE EXCEPTION 'Insufficient stock for ISBN % (available: %, requested: %)',
                v_rec.isbn, v_rec.stock_quantity, v_rec.quantity;
        END IF;

        v_total_price := v_total_price + (v_rec.quantity * v_rec.selling_price);
    END LOOP;

    INSERT INTO customer_orders (user_id, total_price, payment_status)
    VALUES (p_user_id, v_total_price, 'Validated')
    RETURNING customer_orders.order_id, customer_orders.order_date, customer_orders.payment_status
    INTO v_order_id, v_order_date, v_pay_status;

    INSERT INTO order_items (order_id, isbn, quantity, unit_price)
    SELECT v_order_id, ci.isbn, ci.quantity, b.selling_price
    FROM cart_items ci
    JOIN books b ON b.isbn = ci.isbn
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.isbn;

    UPDATE books b
    SET stock_quantity = b.stock_quantity - ci.quantity
    FROM cart_items ci
    WHERE ci.cart_id = v_cart_id
      AND b.isbn = ci.isbn;

    DELETE FROM cart_items
    WHERE cart_id = v_cart_id;

    UPDATE carts
    SET updated_at = CURRENT_TIMESTAMP
    WHERE cart_id = v_cart_id;

    RETURN QUERY
    SELECT v_order_id, v_order_date, v_total_price, v_pay_status;
END;
$$;

COMMIT;
