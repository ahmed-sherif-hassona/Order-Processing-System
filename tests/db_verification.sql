-- Automated PostgreSQL Verification Suite
-- Runs all assertions inside a transaction and rolls back test mutations
-- so the seeded database state remains clean.

BEGIN;

DO $$
DECLARE
    v_pub_id         INTEGER;
    v_alice_id       INTEGER;
    v_bob_id         INTEGER;
    v_admin_id       INTEGER;
    v_count          BIGINT;
    v_amount         NUMERIC(12, 2);
    v_stock_before   INTEGER;
    v_stock_after    INTEGER;
    v_po_id          INTEGER;
    v_confirmed_at   TIMESTAMPTZ;
    v_order_id       INTEGER;
    v_order_total    NUMERIC(12, 2);
    v_hist_price     NUMERIC(10, 2);
    v_top_users      TEXT[];
    v_top_isbns      TEXT[];
    v_failed         BOOLEAN;
BEGIN
    SELECT publisher_id INTO v_pub_id FROM publishers WHERE name = 'MIT Press';
    SELECT user_id INTO v_alice_id FROM users WHERE username = 'alice';
    SELECT user_id INTO v_bob_id FROM users WHERE username = 'bob';
    SELECT user_id INTO v_admin_id FROM users WHERE username = 'admin';

    -- 1. Check constraints: invalid category, invalid ISBN, negative stock, fixed reorder qty
    v_failed := FALSE;
    BEGIN
        INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock)
        VALUES ('9780000000001', 'Bad Category', v_pub_id, 2020, 10.00, 'Fiction', 5, 2);
    EXCEPTION WHEN check_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Invalid book category was allowed'; END IF;

    v_failed := FALSE;
    BEGIN
        INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock)
        VALUES ('BAD-ISBN-123', 'Bad ISBN', v_pub_id, 2020, 10.00, 'Science', 5, 2);
    EXCEPTION WHEN check_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Invalid ISBN format was allowed'; END IF;

    v_failed := FALSE;
    BEGIN
        UPDATE books SET stock_quantity = -1 WHERE isbn = '0131103628';
    EXCEPTION WHEN check_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Negative stock was allowed'; END IF;

    v_failed := FALSE;
    BEGIN
        INSERT INTO users (username, password_hash, role, first_name, last_name, email, phone, shipping_address)
        VALUES ('badcust', 'hash', 'Customer', 'Bad', 'Cust', 'badcust@example.com', NULL, 'Addr');
    EXCEPTION WHEN check_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Customer without phone was allowed'; END IF;

    v_failed := FALSE;
    BEGIN
        INSERT INTO publisher_orders (isbn, publisher_id, quantity)
        VALUES ('0131103628', v_pub_id, 5);
    EXCEPTION WHEN check_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Publisher order quantity != 10 was allowed'; END IF;

    -- Integrity guards: Admin cannot own a cart; future publication year rejected
    v_failed := FALSE;
    BEGIN
        INSERT INTO carts (user_id) VALUES (v_admin_id);
    EXCEPTION WHEN raise_exception THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Admin was allowed to own a cart'; END IF;

    v_failed := FALSE;
    BEGIN
        INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock)
        VALUES ('9780000000002', 'Future Book', v_pub_id, (EXTRACT(YEAR FROM CURRENT_DATE)::INT + 2)::SMALLINT, 10.00, 'Science', 5, 2);
    EXCEPTION WHEN raise_exception THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Future publication year was allowed'; END IF;
    RAISE NOTICE 'PASS [1/10]: Schema constraints & integrity guards';

    -- 2. Auto-replenishment trigger: strict threshold crossing & no order on insert
    INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock)
    VALUES ('9780000000010', 'Init Below Threshold', v_pub_id, 2020, 20.00, 'Science', 3, 10);

    SELECT COUNT(*) INTO v_count FROM publisher_orders WHERE isbn = '9780000000010';
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: Auto-order created on INSERT'; END IF;

    INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock)
    VALUES ('9780000000011', 'Boundary Test A', v_pub_id, 2020, 20.00, 'Science', 12, 10);

    UPDATE books SET stock_quantity = 10 WHERE isbn = '9780000000011';
    SELECT COUNT(*) INTO v_count FROM publisher_orders WHERE isbn = '9780000000011';
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: Auto-order created when stock == minimum_stock'; END IF;

    UPDATE books SET stock_quantity = 9 WHERE isbn = '9780000000011';
    SELECT COUNT(*) INTO v_count FROM publisher_orders WHERE isbn = '9780000000011';
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: Auto-order created when OLD.stock == minimum_stock'; END IF;

    INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock)
    VALUES ('9780000000012', 'Crossing Test B', v_pub_id, 2020, 20.00, 'Science', 12, 10);

    UPDATE books SET stock_quantity = 9 WHERE isbn = '9780000000012';
    SELECT COUNT(*) INTO v_count FROM publisher_orders
    WHERE isbn = '9780000000012' AND status = 'Pending' AND quantity = 10 AND publisher_id = v_pub_id;
    IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: Expected 1 Pending order on strict crossing, got %', v_count; END IF;

    UPDATE books SET stock_quantity = 4 WHERE isbn = '9780000000012';
    SELECT COUNT(*) INTO v_count FROM publisher_orders WHERE isbn = '9780000000012';
    IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: Duplicate auto-order created when already below threshold'; END IF;
    RAISE NOTICE 'PASS [2/10]: Auto-replenishment strict threshold-crossing trigger';

    -- 3. Publisher order confirmation trigger: +10 once, reject re-confirm & revert
    SELECT publisher_order_id INTO v_po_id
    FROM publisher_orders
    WHERE isbn = '9780000000012' AND status = 'Pending';

    SELECT stock_quantity INTO v_stock_before FROM books WHERE isbn = '9780000000012';
    UPDATE publisher_orders SET status = 'Confirmed' WHERE publisher_order_id = v_po_id;

    SELECT stock_quantity INTO v_stock_after FROM books WHERE isbn = '9780000000012';
    SELECT confirmed_at INTO v_confirmed_at FROM publisher_orders WHERE publisher_order_id = v_po_id;
    IF v_stock_after <> v_stock_before + 10 OR v_confirmed_at IS NULL THEN
        RAISE EXCEPTION 'FAIL: Confirmation did not increment stock by 10 or set confirmed_at';
    END IF;

    v_failed := FALSE;
    BEGIN
        UPDATE publisher_orders SET status = 'Confirmed' WHERE publisher_order_id = v_po_id;
    EXCEPTION WHEN raise_exception THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Re-confirming Confirmed order was allowed'; END IF;

    SELECT stock_quantity INTO v_stock_after FROM books WHERE isbn = '9780000000012';
    IF v_stock_after <> v_stock_before + 10 THEN
        RAISE EXCEPTION 'FAIL: Stock changed after rejected re-confirmation';
    END IF;

    v_failed := FALSE;
    BEGIN
        UPDATE publisher_orders SET status = 'Pending' WHERE publisher_order_id = v_po_id;
    EXCEPTION WHEN raise_exception THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Reverting Confirmed order to Pending was allowed'; END IF;
    RAISE NOTICE 'PASS [3/10]: Publisher order confirmation & single-increment guard';

    -- 4. RESTRICT deletion protection on referenced books and publishers
    v_failed := FALSE;
    BEGIN
        DELETE FROM books WHERE isbn = '0131103628';
    EXCEPTION WHEN foreign_key_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Deleting book referenced by orders was allowed'; END IF;

    v_failed := FALSE;
    BEGIN
        DELETE FROM publishers WHERE publisher_id = v_pub_id;
    EXCEPTION WHEN foreign_key_violation THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Deleting publisher referenced by books/orders was allowed'; END IF;
    RAISE NOTICE 'PASS [4/10]: RESTRICT deletion protections for books and publishers';

    -- 5. Search & Cart queries (verified on seeded data before checkout tests)
    SELECT COUNT(*) INTO v_count FROM search_books(p_isbn => '0131103628');
    IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: Search by ISBN expected 1, got %', v_count; END IF;

    SELECT COUNT(*) INTO v_count FROM search_books(p_title => 'algorithms');
    IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: Search by title expected 1, got %', v_count; END IF;

    SELECT COUNT(*) INTO v_count FROM search_books(p_category => 'Science');
    IF v_count < 4 THEN RAISE EXCEPTION 'FAIL: Search by category Science expected >= 4, got %', v_count; END IF;

    SELECT COUNT(*) INTO v_count FROM search_books(p_author => 'Ritchie');
    IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: Search by co-author expected 1, got %', v_count; END IF;

    SELECT COUNT(*) INTO v_count FROM search_books(p_publisher => 'Penguin');
    IF v_count <> 3 THEN RAISE EXCEPTION 'FAIL: Search by publisher expected 3, got %', v_count; END IF;

    SELECT COUNT(*), MAX(cart_total) INTO v_count, v_amount FROM get_cart_items(v_alice_id);
    IF v_count <> 2 OR v_amount <> 125.00 THEN
        RAISE EXCEPTION 'FAIL: Alice cart expected 2 items / 125.00, got % / %', v_count, v_amount;
    END IF;
    RAISE NOTICE 'PASS [5/10]: Multi-criteria book search & cart view queries';

    -- 6. Report 1: Sales summary by date range
    SELECT total_books_sold, total_sales_amount INTO v_count, v_amount
    FROM report_sales_by_date_range(CURRENT_TIMESTAMP - INTERVAL '30 days', CURRENT_TIMESTAMP);
    IF v_count <> 12 OR v_amount <> 620.00 THEN
        RAISE EXCEPTION 'FAIL: Report 1 (30d) expected 12 / 620.00, got % / %', v_count, v_amount;
    END IF;

    SELECT total_books_sold, total_sales_amount INTO v_count, v_amount
    FROM report_sales_by_date_range(CURRENT_TIMESTAMP - INTERVAL '1 year', CURRENT_TIMESTAMP);
    IF v_count <> 40 OR v_amount <> 1469.00 THEN
        RAISE EXCEPTION 'FAIL: Report 1 (1y) expected 40 / 1469.00, got % / %', v_count, v_amount;
    END IF;
    RAISE NOTICE 'PASS [6/10]: Report 1 (sales summary by date range)';

    -- 7. Report 2: Top 5 customers in rolling last 3 months
    SELECT ARRAY_AGG(username ORDER BY total_purchase_amount DESC, user_id ASC)
    INTO v_top_users
    FROM report_top_customers_last_3_months();
    IF v_top_users <> ARRAY['alice', 'bob', 'carol', 'dave', 'eve'] THEN
        RAISE EXCEPTION 'FAIL: Report 2 expected [alice,bob,carol,dave,eve], got %', v_top_users;
    END IF;
    RAISE NOTICE 'PASS [7/10]: Report 2 (top 5 customers in rolling 3 months)';

    -- 8. Report 3 (Top 3 in category with ISBN ASC tie-break), Report 4, Report 5
    SELECT ARRAY_AGG(isbn ORDER BY total_copies_sold DESC, isbn ASC)
    INTO v_top_isbns
    FROM report_top_books_by_category('Science');
    IF v_top_isbns <> ARRAY['9780596517748', '0131103628', '9780134685991'] THEN
        RAISE EXCEPTION 'FAIL: Report 3 (Science) expected [9780596517748,0131103628,9780134685991], got %', v_top_isbns;
    END IF;

    SELECT order_count INTO v_count FROM report_publisher_order_count('9780596517748');
    IF v_count <> 2 THEN
        RAISE EXCEPTION 'FAIL: Report 4 expected 2 (Pending+Confirmed), got %', v_count;
    END IF;

    SELECT COUNT(*) INTO v_count FROM report_pending_publisher_orders();
    IF v_count <> 2 THEN
        RAISE EXCEPTION 'FAIL: Report 5 expected 2 Pending orders, got %', v_count;
    END IF;
    RAISE NOTICE 'PASS [8/10]: Reports 3, 4, and 5';

    -- 9. Atomic checkout: rollback on insufficient stock + full success + auto-replenish
    v_failed := FALSE;
    BEGIN
        PERFORM * FROM checkout_cart(v_bob_id);
    EXCEPTION WHEN raise_exception THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Empty cart checkout was allowed'; END IF;

    -- Add an over-stock item to alice's cart and verify atomic rollback leaves 0131103628 stock untouched
    SELECT stock_quantity INTO v_stock_before FROM books WHERE isbn = '0131103628';
    INSERT INTO cart_items (cart_id, isbn, quantity)
    VALUES ((SELECT cart_id FROM carts WHERE user_id = v_alice_id), '9780198806998', 999);

    v_failed := FALSE;
    BEGIN
        PERFORM * FROM checkout_cart(v_alice_id);
    EXCEPTION WHEN raise_exception THEN
        v_failed := TRUE;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'FAIL: Checkout with insufficient stock was allowed'; END IF;

    SELECT stock_quantity INTO v_stock_after FROM books WHERE isbn = '0131103628';
    IF v_stock_after <> v_stock_before THEN
        RAISE EXCEPTION 'FAIL: Checkout rollback did not preserve stock for other cart items';
    END IF;

    -- Fix cart so 9780596517748 (stock 12, min 10) drops to 9 and triggers replenishment during checkout
    DELETE FROM cart_items
    WHERE cart_id = (SELECT cart_id FROM carts WHERE user_id = v_alice_id)
      AND isbn = '9780198806998';
    INSERT INTO cart_items (cart_id, isbn, quantity)
    VALUES ((SELECT cart_id FROM carts WHERE user_id = v_alice_id), '9780596517748', 3);

    SELECT order_id, total_price INTO v_order_id, v_order_total
    FROM checkout_cart(v_alice_id);

    IF v_order_total <> 215.00 THEN
        RAISE EXCEPTION 'FAIL: Checkout total expected 215.00, got %', v_order_total;
    END IF;

    SELECT COUNT(*) INTO v_count
    FROM cart_items WHERE cart_id = (SELECT cart_id FROM carts WHERE user_id = v_alice_id);
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: Cart was not cleared after checkout'; END IF;

    SELECT stock_quantity INTO v_stock_after FROM books WHERE isbn = '9780596517748';
    IF v_stock_after <> 9 THEN RAISE EXCEPTION 'FAIL: Book stock expected 9 after checkout, got %', v_stock_after; END IF;

    SELECT order_count INTO v_count FROM report_publisher_order_count('9780596517748');
    IF v_count <> 3 THEN RAISE EXCEPTION 'FAIL: Checkout crossing threshold did not create publisher order'; END IF;
    RAISE NOTICE 'PASS [9/10]: Atomic checkout (rollback, deduction, cart clear, auto-replenish)';

    -- 10. Historical price preservation after catalog price update
    UPDATE books SET selling_price = 99.99 WHERE isbn = '0131103628';
    SELECT unit_price INTO v_hist_price
    FROM get_customer_order_history(v_alice_id)
    WHERE order_id = v_order_id AND isbn = '0131103628';

    IF v_hist_price <> 40.00 THEN
        RAISE EXCEPTION 'FAIL: Historical unit_price changed after catalog update (got %)', v_hist_price;
    END IF;
    RAISE NOTICE 'PASS [10/10]: Historical price preservation in completed orders';
END;
$$;

ROLLBACK;
