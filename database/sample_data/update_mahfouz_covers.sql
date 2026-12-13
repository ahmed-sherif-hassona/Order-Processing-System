-- Idempotent update for the 14 Arabic Naguib Mahfouz novel covers stored locally under
-- frontend/public/images/books/naguib-mahfouz/.
-- Only populates cover_image_url where it is currently NULL; never overwrites existing valid covers.

BEGIN;

UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9773160524.jpg'    WHERE isbn = '9773160524'    AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915165.png' WHERE isbn = '9789770915165' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770930847.png' WHERE isbn = '9789770930847' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9773161641.jpg'    WHERE isbn = '9773161641'    AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770930854.jpg' WHERE isbn = '9789770930854' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9773160106.jpg'    WHERE isbn = '9773160106'    AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915899.jpg' WHERE isbn = '9789770915899' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915134.jpg' WHERE isbn = '9789770915134' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915110.jpg' WHERE isbn = '9789770915110' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770915226.jpg' WHERE isbn = '9789770915226' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770914908.jpg' WHERE isbn = '9789770914908' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9771101366.jpg'    WHERE isbn = '9771101366'    AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9789770914953.jpg' WHERE isbn = '9789770914953' AND cover_image_url IS NULL;
UPDATE books SET cover_image_url = '/images/books/naguib-mahfouz/9771102885.jpg'    WHERE isbn = '9771102885'    AND cover_image_url IS NULL;

COMMIT;
