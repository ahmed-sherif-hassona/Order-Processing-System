-- Idempotent update assigning locally stored, visually verified covers to all 35 books.
-- Updates only rows with NULL or legacy external Open Library URLs; never overwrites custom covers.

BEGIN;

-- 10 Other-Author English Books -> /images/books/other-authors/<isbn>.jpg
UPDATE books SET cover_image_url = '/images/books/other-authors/0131103628.jpg'    WHERE isbn = '0131103628'    AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780262033848.jpg' WHERE isbn = '9780262033848' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780596517748.jpg' WHERE isbn = '9780596517748' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780134685991.jpg' WHERE isbn = '9780134685991' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780714832470.jpg' WHERE isbn = '9780714832470' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780140449334.jpg' WHERE isbn = '9780140449334' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780345384560.jpg' WHERE isbn = '9780345384560' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9781631492228.jpg' WHERE isbn = '9781631492228' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9780198806998.jpg' WHERE isbn = '9780198806998' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/other-authors/9781501121470.jpg' WHERE isbn = '9781501121470' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');

-- 11 Previously External Naguib Mahfouz Novels -> /images/books/naguib-mahfouz/<isbn>.jpg
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915127.jpg' WHERE isbn = '9789770915127' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770914922.jpg' WHERE isbn = '9789770914922' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770916094.jpg' WHERE isbn = '9789770916094' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915875.jpg' WHERE isbn = '9789770915875' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770930816.jpg' WHERE isbn = '9789770930816' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770930762.jpg' WHERE isbn = '9789770930762' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915349.jpg' WHERE isbn = '9789770915349' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770914991.jpg' WHERE isbn = '9789770914991' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915172.jpg' WHERE isbn = '9789770915172' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789773164690.jpg' WHERE isbn = '9789773164690' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770930779.jpg' WHERE isbn = '9789770930779' AND (cover_image_url IS NULL OR cover_image_url LIKE 'https://covers.openlibrary.org/%');

COMMIT;
