-- Online Bookstore / Order Processing System - Academic Sample Data
-- Intended for a fresh database after running schema.sql, triggers.sql,
-- publisher_order_confirmation.sql, procedures.sql, and queries.sql.

BEGIN;

-- Users: 1 Admin (nullable phone/shipping_address) + 6 Customers
-- Local academic demo accounts (bcrypt hashes only; see README.md for demo login details)
INSERT INTO users (username, password_hash, role, first_name, last_name, email, phone, shipping_address)
VALUES
    ('admin', '$2b$10$lizZ.CAB3iP4MH1mm.BYie3RqA4rVnsa.6skPjW2MsfofkLGCRTEa', 'Admin',    'System', 'Admin',   'admin@bookstore.local', NULL,           NULL),
    ('alice', '$2b$10$/HzE1LCnvK43koQ3NZV3LOTUhhSvhhdd7LAniUyzYFvpIyscbakmm', 'Customer', 'Alice',  'Morgan',  'alice@example.com',     '555-0101',     '101 Maple St, Cairo'),
    ('bob',   '$2b$10$/HzE1LCnvK43koQ3NZV3LOTUhhSvhhdd7LAniUyzYFvpIyscbakmm', 'Customer', 'Bob',    'Carter',  'bob@example.com',       '555-0102',     '202 Oak Ave, Cairo'),
    ('carol', '$2b$10$/HzE1LCnvK43koQ3NZV3LOTUhhSvhhdd7LAniUyzYFvpIyscbakmm', 'Customer', 'Carol',  'Hayes',   'carol@example.com',     '555-0103',     '303 Cedar Rd, Giza'),
    ('dave',  '$2b$10$/HzE1LCnvK43koQ3NZV3LOTUhhSvhhdd7LAniUyzYFvpIyscbakmm', 'Customer', 'Dave',   'Lin',     'dave@example.com',      '555-0104',     '404 Pine Blvd, Alexandria'),
    ('eve',   '$2b$10$/HzE1LCnvK43koQ3NZV3LOTUhhSvhhdd7LAniUyzYFvpIyscbakmm', 'Customer', 'Eve',    'Nasser',  'eve@example.com',       '555-0105',     '505 Nile Corniche, Cairo'),
    ('frank', '$2b$10$/HzE1LCnvK43koQ3NZV3LOTUhhSvhhdd7LAniUyzYFvpIyscbakmm', 'Customer', 'Frank',  'Sami',    'frank@example.com',     '555-0106',     '606 Palm Dr, Giza');

-- Publishers
INSERT INTO publishers (name, address)
VALUES
    ('O''Reilly Media',          '1005 Gravenstein Hwy N, Sebastopol, CA'),
    ('MIT Press',                'One Broadway, Cambridge, MA'),
    ('Penguin Classics',         '80 Strand, London, UK'),
    ('Oxford University Press',  'Great Clarendon St, Oxford, UK');

-- Publisher Phones (1 or 2 phones per publisher)
INSERT INTO publisher_phones (publisher_id, phone_number)
VALUES
    ((SELECT publisher_id FROM publishers WHERE name = 'O''Reilly Media'),         '+1-707-827-7000'),
    ((SELECT publisher_id FROM publishers WHERE name = 'O''Reilly Media'),         '+1-800-889-8969'),
    ((SELECT publisher_id FROM publishers WHERE name = 'MIT Press'),               '+1-617-253-5646'),
    ((SELECT publisher_id FROM publishers WHERE name = 'MIT Press'),               '+1-800-405-1619'),
    ((SELECT publisher_id FROM publishers WHERE name = 'Penguin Classics'),        '+44-20-7139-3000'),
    ((SELECT publisher_id FROM publishers WHERE name = 'Oxford University Press'), '+44-1865-556767');

-- Authors
INSERT INTO authors (name)
VALUES
    ('Brian W. Kernighan'),
    ('Dennis M. Ritchie'),
    ('Thomas H. Cormen'),
    ('Charles E. Leiserson'),
    ('Douglas Crockford'),
    ('Joshua Bloch'),
    ('Ernst Gombrich'),
    ('Karen Armstrong'),
    ('Mary Beard'),
    ('Tim Marshall');

-- Books (10 books covering all 5 categories, ISBN-10 and ISBN-13)
INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock, cover_image_url)
VALUES
    ('0131103628',    'The C Programming Language',            (SELECT publisher_id FROM publishers WHERE name = 'O''Reilly Media'),         1988, 40.00, 'Science',   20,  5, '/images/books/other-authors/0131103628.jpg'),
    ('9780262033848', 'Introduction to Algorithms',            (SELECT publisher_id FROM publishers WHERE name = 'MIT Press'),               2009, 80.00, 'Science',   15,  5, '/images/books/other-authors/9780262033848.jpg'),
    ('9780596517748', 'JavaScript: The Good Parts',            (SELECT publisher_id FROM publishers WHERE name = 'O''Reilly Media'),         2008, 30.00, 'Science',   12, 10, '/images/books/other-authors/9780596517748.jpg'),
    ('9780134685991', 'Effective Java',                        (SELECT publisher_id FROM publishers WHERE name = 'O''Reilly Media'),         2018, 50.00, 'Science',   18,  5, '/images/books/other-authors/9780134685991.jpg'),
    ('9780714832470', 'The Story of Art',                      (SELECT publisher_id FROM publishers WHERE name = 'Penguin Classics'),        1995, 45.00, 'Art',       14,  5, '/images/books/other-authors/9780714832470.jpg'),
    ('9780140449334', 'Ways of Seeing',                        (SELECT publisher_id FROM publishers WHERE name = 'Penguin Classics'),        1972, 20.00, 'Art',       10,  4, '/images/books/other-authors/9780140449334.jpg'),
    ('9780345384560', 'A History of God',                      (SELECT publisher_id FROM publishers WHERE name = 'Oxford University Press'), 1993, 25.00, 'Religion',  11,  5, '/images/books/other-authors/9780345384560.jpg'),
    ('9781631492228', 'SPQR: A History of Ancient Rome',       (SELECT publisher_id FROM publishers WHERE name = 'Penguin Classics'),        2015, 35.00, 'History',   16,  5, '/images/books/other-authors/9781631492228.jpg'),
    ('9780198806998', 'The Rise and Fall of Classical Greece', (SELECT publisher_id FROM publishers WHERE name = 'Oxford University Press'), 2015, 30.00, 'History',    9,  5, '/images/books/other-authors/9780198806998.jpg'),
    ('9781501121470', 'Prisoners of Geography',                (SELECT publisher_id FROM publishers WHERE name = 'Oxford University Press'), 2015, 28.00, 'Geography', 13,  5, '/images/books/other-authors/9781501121470.jpg');

-- Book-Author mappings (including multi-author books)
INSERT INTO book_authors (isbn, author_id)
VALUES
    ('0131103628',    (SELECT author_id FROM authors WHERE name = 'Brian W. Kernighan')),
    ('0131103628',    (SELECT author_id FROM authors WHERE name = 'Dennis M. Ritchie')),
    ('9780262033848', (SELECT author_id FROM authors WHERE name = 'Thomas H. Cormen')),
    ('9780262033848', (SELECT author_id FROM authors WHERE name = 'Charles E. Leiserson')),
    ('9780596517748', (SELECT author_id FROM authors WHERE name = 'Douglas Crockford')),
    ('9780134685991', (SELECT author_id FROM authors WHERE name = 'Joshua Bloch')),
    ('9780714832470', (SELECT author_id FROM authors WHERE name = 'Ernst Gombrich')),
    ('9780140449334', (SELECT author_id FROM authors WHERE name = 'Ernst Gombrich')),
    ('9780345384560', (SELECT author_id FROM authors WHERE name = 'Karen Armstrong')),
    ('9781631492228', (SELECT author_id FROM authors WHERE name = 'Mary Beard')),
    ('9780198806998', (SELECT author_id FROM authors WHERE name = 'Mary Beard')),
    ('9781501121470', (SELECT author_id FROM authors WHERE name = 'Tim Marshall'));

-- Historical Customer Orders (6 within rolling 3 months + 1 older than 3 months)
WITH inserted_orders AS (
    INSERT INTO customer_orders (user_id, order_date, total_price, payment_status)
    VALUES
        ((SELECT user_id FROM users WHERE username = 'alice'), CURRENT_TIMESTAMP - INTERVAL '10 days',  330.00, 'Validated'),
        ((SELECT user_id FROM users WHERE username = 'bob'),   CURRENT_TIMESTAMP - INTERVAL '20 days',  290.00, 'Validated'),
        ((SELECT user_id FROM users WHERE username = 'carol'), CURRENT_TIMESTAMP - INTERVAL '35 days',  190.00, 'Validated'),
        ((SELECT user_id FROM users WHERE username = 'dave'),  CURRENT_TIMESTAMP - INTERVAL '50 days',  150.00, 'Validated'),
        ((SELECT user_id FROM users WHERE username = 'eve'),   CURRENT_TIMESTAMP - INTERVAL '70 days',  109.00, 'Validated'),
        ((SELECT user_id FROM users WHERE username = 'frank'), CURRENT_TIMESTAMP - INTERVAL '80 days',   40.00, 'Validated'),
        ((SELECT user_id FROM users WHERE username = 'frank'), CURRENT_TIMESTAMP - INTERVAL '4 months', 360.00, 'Validated')
    RETURNING order_id, user_id, total_price
)
INSERT INTO order_items (order_id, isbn, quantity, unit_price)
SELECT io.order_id, v.isbn, v.quantity, v.unit_price
FROM inserted_orders io
JOIN users u ON u.user_id = io.user_id
JOIN (
    VALUES
        ('alice', 330.00, '9780262033848',  3, 80.00),
        ('alice', 330.00, '9780714832470',  2, 45.00),
        -- Historical unit_price 35.00 differs from current catalog price 40.00
        ('bob',   290.00, '0131103628',     4, 35.00),
        ('bob',   290.00, '9780134685991',  3, 50.00),
        ('carol', 190.00, '9780134685991',  1, 50.00),
        ('carol', 190.00, '9781631492228',  4, 35.00),
        ('dave',  150.00, '9780596517748',  5, 30.00),
        ('eve',   109.00, '9781501121470',  3, 28.00),
        ('eve',   109.00, '9780345384560',  1, 25.00),
        ('frank',  40.00, '9780140449334',  2, 20.00),
        ('frank', 360.00, '9780198806998', 12, 30.00)
) AS v(username, order_total, isbn, quantity, unit_price)
    ON u.username = v.username AND io.total_price = v.order_total;

-- Publisher Orders (mix of Confirmed and Pending)
INSERT INTO publisher_orders (isbn, publisher_id, quantity, order_date, status, confirmed_at)
VALUES
    ('9780596517748', (SELECT publisher_id FROM books WHERE isbn = '9780596517748'), 10, CURRENT_TIMESTAMP - INTERVAL '15 days', 'Confirmed', CURRENT_TIMESTAMP - INTERVAL '13 days'),
    ('9780596517748', (SELECT publisher_id FROM books WHERE isbn = '9780596517748'), 10, CURRENT_TIMESTAMP - INTERVAL '2 days',  'Pending',   NULL),
    ('9780198806998', (SELECT publisher_id FROM books WHERE isbn = '9780198806998'), 10, CURRENT_TIMESTAMP - INTERVAL '1 day',   'Pending',   NULL),
    ('0131103628',    (SELECT publisher_id FROM books WHERE isbn = '0131103628'),    10, CURRENT_TIMESTAMP - INTERVAL '25 days', 'Confirmed', CURRENT_TIMESTAMP - INTERVAL '24 days');

-- Sample active cart for alice
WITH alice_cart AS (
    INSERT INTO carts (user_id)
    VALUES ((SELECT user_id FROM users WHERE username = 'alice'))
    RETURNING cart_id
)
INSERT INTO cart_items (cart_id, isbn, quantity)
SELECT cart_id, v.isbn, v.quantity
FROM alice_cart
CROSS JOIN (
    VALUES
        ('0131103628',    2),
        ('9780714832470', 1)
) AS v(isbn, quantity);

-- Verified Arabic Naguib Mahfouz Novels Collection (Dar El Shorouk / Maktabat Misr)
INSERT INTO publishers (name, address)
VALUES
    ('دار الشروق', '8 شارع سيبويه المصري، مدينة نصر، القاهرة، مصر'),
    ('مكتبة مصر',  '3 شارع كامل صدقي، الفجالة، القاهرة، مصر')
ON CONFLICT (name) DO NOTHING;

INSERT INTO publisher_phones (publisher_id, phone_number)
VALUES
    ((SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), '+20-2-24023399'),
    ((SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  '+20-2-25908920')
ON CONFLICT (publisher_id, phone_number) DO NOTHING;

INSERT INTO authors (name)
SELECT 'نجيب محفوظ'
WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'نجيب محفوظ');

INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock, cover_image_url)
VALUES
    ('9789770915127', 'رادوبيس',              (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1943, 14.00, 'History',   18, 5, '/images/books/naguib-mahfouz/9789770915127.jpg'),
    ('9773160524',    'كفاح طيبة',            (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1944, 15.00, 'History',   16, 5, '/images/books/naguib-mahfouz/9773160524.jpg'),
    ('9789770914922', 'خان الخليلي',          (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1945, 16.00, 'Art',       20, 5, '/images/books/naguib-mahfouz/9789770914922.jpg'),
    ('9789770915165', 'زقاق المدق',           (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1947, 17.00, 'Art',       22, 5, '/images/books/naguib-mahfouz/9789770915165.png'),
    ('9789770916094', 'السراب',               (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1948, 18.00, 'Art',       15, 5, '/images/books/naguib-mahfouz/9789770916094.jpg'),
    ('9789770915875', 'بداية ونهاية',         (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1949, 18.00, 'Art',       19, 5, '/images/books/naguib-mahfouz/9789770915875.jpg'),
    ('9789770930816', 'بين القصرين',          (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1956, 22.00, 'History',   25, 5, '/images/books/naguib-mahfouz/9789770930816.jpg'),
    ('9789770930762', 'قصر الشوق',            (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1957, 22.00, 'History',   24, 5, '/images/books/naguib-mahfouz/9789770930762.jpg'),
    ('9789770930847', 'السكرية',              (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1957, 20.00, 'History',   21, 5, '/images/books/naguib-mahfouz/9789770930847.png'),
    ('9789770915349', 'أولاد حارتنا',         (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1959, 24.00, 'Religion',  20, 5, '/images/books/naguib-mahfouz/9789770915349.jpg'),
    ('9773161641',    'اللص والكلاب',         (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1961, 15.00, 'Art',       18, 5, '/images/books/naguib-mahfouz/9773161641.jpg'),
    ('9789770930854', 'السمان والخريف',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1962, 15.00, 'Art',       14, 5, '/images/books/naguib-mahfouz/9789770930854.jpg'),
    ('9789770914991', 'الطريق',               (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1964, 15.00, 'Art',       16, 5, '/images/books/naguib-mahfouz/9789770914991.jpg'),
    ('9773160106',    'الشحاذ',               (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1965, 15.00, 'Art',       13, 5, '/images/books/naguib-mahfouz/9773160106.jpg'),
    ('9789770915899', 'ثرثرة فوق النيل',      (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1966, 15.00, 'Art',       17, 5, '/images/books/naguib-mahfouz/9789770915899.jpg'),
    ('9789770915172', 'ميرامار',              (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1967, 15.00, 'Art',       19, 5, '/images/books/naguib-mahfouz/9789770915172.jpg'),
    ('9789770915134', 'الكرنك',               (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1974, 14.00, 'History',   15, 5, '/images/books/naguib-mahfouz/9789770915134.jpg'),
    ('9789770915110', 'حضرة المحترم',         (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1975, 15.00, 'Art',       16, 5, '/images/books/naguib-mahfouz/9789770915110.jpg'),
    ('9789770915226', 'ملحمة الحرافيش',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1977, 24.00, 'Art',       22, 5, '/images/books/naguib-mahfouz/9789770915226.jpg'),
    ('9789773164690', 'أفراح القبة',          (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1981, 15.00, 'Art',       18, 5, '/images/books/naguib-mahfouz/9789773164690.jpg'),
    ('9789770930779', 'ليالي ألف ليلة',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1982, 17.00, 'Art',       19, 5, '/images/books/naguib-mahfouz/9789770930779.jpg'),
    ('9789770914908', 'رحلة ابن فطومة',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1983, 15.00, 'Geography', 16, 5, '/images/books/naguib-mahfouz/9789770914908.jpg'),
    ('9771101366',    'العائش في الحقيقة',    (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1985, 15.00, 'History',   14, 5, '/images/books/naguib-mahfouz/9771101366.jpg'),
    ('9789770914953', 'يوم قتل الزعيم',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1985, 14.00, 'History',   15, 5, '/images/books/naguib-mahfouz/9789770914953.jpg'),
    ('9771102885',    'حديث الصباح والمساء',  (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1987, 16.00, 'History',   17, 5, '/images/books/naguib-mahfouz/9771102885.jpg')
ON CONFLICT (isbn) DO NOTHING;

INSERT INTO book_authors (isbn, author_id)
SELECT b.isbn, a.author_id
FROM books b
JOIN authors a ON a.name = 'نجيب محفوظ'
WHERE b.isbn IN (
    '9789770915127', '9773160524',    '9789770914922', '9789770915165', '9789770916094',
    '9789770915875', '9789770930816', '9789770930762', '9789770930847', '9789770915349',
    '9773161641',    '9789770930854', '9789770914991', '9773160106',    '9789770915899',
    '9789770915172', '9789770915134', '9789770915110', '9789770915226', '9789773164690',
    '9789770930779', '9789770914908', '9771101366',    '9789770914953', '9771102885'
)
ON CONFLICT (isbn, author_id) DO NOTHING;

COMMIT;
