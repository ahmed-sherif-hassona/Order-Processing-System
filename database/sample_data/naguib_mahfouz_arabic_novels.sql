-- Verified Arabic Naguib Mahfouz Novels Collection
-- Metadata & Arabic-edition cover sources: Open Library Arabic editions (Dar El Shorouk / Maktabat Misr)
-- Idempotent: safe to run on an already-seeded database without duplicating authors, publishers, or books.

BEGIN;

-- Arabic Publishers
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

-- Reuse single author record for Naguib Mahfouz
INSERT INTO authors (name)
SELECT 'نجيب محفوظ'
WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'نجيب محفوظ');

-- 25 Verified Published Arabic Novels (real ISBN-10 / ISBN-13; verified Arabic edition covers)
INSERT INTO books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, minimum_stock, cover_image_url)
VALUES
    ('9789770915127', 'رادوبيس',              (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1943, 14.00, 'History',   18, 5, 'https://covers.openlibrary.org/b/id/10866259-L.jpg'),
    ('9773160524',    'كفاح طيبة',            (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1944, 15.00, 'History',   16, 5, '/images/books/naguib-mahfouz/9773160524.jpg'),
    ('9789770914922', 'خان الخليلي',          (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1945, 16.00, 'Art',       20, 5, 'https://covers.openlibrary.org/b/id/10866255-L.jpg'),
    ('9789770915165', 'زقاق المدق',           (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1947, 17.00, 'Art',       22, 5, '/images/books/naguib-mahfouz/9789770915165.png'),
    ('9789770916094', 'السراب',               (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1948, 18.00, 'Art',       15, 5, 'https://covers.openlibrary.org/b/id/10837620-L.jpg'),
    ('9789770915875', 'بداية ونهاية',         (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1949, 18.00, 'Art',       19, 5, 'https://covers.openlibrary.org/b/id/13211794-L.jpg'),
    ('9789770930816', 'بين القصرين',          (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1956, 22.00, 'History',   25, 5, 'https://covers.openlibrary.org/b/id/14816592-L.jpg'),
    ('9789770930762', 'قصر الشوق',            (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1957, 22.00, 'History',   24, 5, 'https://covers.openlibrary.org/b/id/14814083-L.jpg'),
    ('9789770930847', 'السكرية',              (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1957, 20.00, 'History',   21, 5, '/images/books/naguib-mahfouz/9789770930847.png'),
    ('9789770915349', 'أولاد حارتنا',         (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1959, 24.00, 'Religion',  20, 5, 'https://covers.openlibrary.org/b/id/14814096-L.jpg'),
    ('9773161641',    'اللص والكلاب',         (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1961, 15.00, 'Art',       18, 5, '/images/books/naguib-mahfouz/9773161641.jpg'),
    ('9789770930854', 'السمان والخريف',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1962, 15.00, 'Art',       14, 5, '/images/books/naguib-mahfouz/9789770930854.jpg'),
    ('9789770914991', 'الطريق',               (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1964, 15.00, 'Art',       16, 5, 'https://covers.openlibrary.org/b/id/10953006-L.jpg'),
    ('9773160106',    'الشحاذ',               (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1965, 15.00, 'Art',       13, 5, '/images/books/naguib-mahfouz/9773160106.jpg'),
    ('9789770915899', 'ثرثرة فوق النيل',      (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1966, 15.00, 'Art',       17, 5, '/images/books/naguib-mahfouz/9789770915899.jpg'),
    ('9789770915172', 'ميرامار',              (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1967, 15.00, 'Art',       19, 5, 'https://covers.openlibrary.org/b/id/13769883-L.jpg'),
    ('9789770915134', 'الكرنك',               (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1974, 14.00, 'History',   15, 5, '/images/books/naguib-mahfouz/9789770915134.jpg'),
    ('9789770915110', 'حضرة المحترم',         (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1975, 15.00, 'Art',       16, 5, '/images/books/naguib-mahfouz/9789770915110.jpg'),
    ('9789770915226', 'ملحمة الحرافيش',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1977, 24.00, 'Art',       22, 5, '/images/books/naguib-mahfouz/9789770915226.jpg'),
    ('9789773164690', 'أفراح القبة',          (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1981, 15.00, 'Art',       18, 5, 'https://covers.openlibrary.org/b/id/10843968-L.jpg'),
    ('9789770930779', 'ليالي ألف ليلة',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1982, 17.00, 'Art',       19, 5, 'https://covers.openlibrary.org/b/id/13158539-L.jpg'),
    ('9789770914908', 'رحلة ابن فطومة',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1983, 15.00, 'Geography', 16, 5, '/images/books/naguib-mahfouz/9789770914908.jpg'),
    ('9771101366',    'العائش في الحقيقة',    (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1985, 15.00, 'History',   14, 5, '/images/books/naguib-mahfouz/9771101366.jpg'),
    ('9789770914953', 'يوم قتل الزعيم',       (SELECT publisher_id FROM publishers WHERE name = 'دار الشروق'), 1985, 14.00, 'History',   15, 5, '/images/books/naguib-mahfouz/9789770914953.jpg'),
    ('9771102885',    'حديث الصباح والمساء',  (SELECT publisher_id FROM publishers WHERE name = 'مكتبة مصر'),  1987, 16.00, 'History',   17, 5, '/images/books/naguib-mahfouz/9771102885.jpg')
ON CONFLICT (isbn) DO NOTHING;

-- Link all 25 novels to the single نجيب محفوظ author record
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
