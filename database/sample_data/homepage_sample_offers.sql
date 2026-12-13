-- Clearly identifiable, Admin-manageable sample featured books and book offers.
-- Idempotent: only seeds initial featured selections / demo offers when none exist yet.

BEGIN;

-- Mark 6 diverse books across authors and categories as Featured (only if none are featured yet)
UPDATE books
SET is_featured = TRUE
WHERE isbn IN (
    '9780262033848', -- Introduction to Algorithms (Science)
    '9780714832470', -- The Story of Art (Art)
    '9781631492228', -- SPQR: A History of Ancient Rome (History)
    '9781501121470', -- Prisoners of Geography (Geography)
    '9780345384560', -- A History of God (Religion)
    '9789770930816'  -- بين القصرين (History)
)
AND NOT EXISTS (SELECT 1 FROM books WHERE is_featured = TRUE);

-- Seed clearly identifiable demo offers only if book_offers is currently empty
INSERT INTO book_offers (isbn, discount_percent, starts_at, ends_at, is_limited_time, label)
SELECT v.isbn, v.discount_percent, v.starts_at, v.ends_at, v.is_limited_time, v.label
FROM (
    VALUES
        -- Active Limited-Time Offers (with genuine future expiration timestamps)
        ('9780262033848', 20.00, CURRENT_TIMESTAMP - INTERVAL '1 day',  CURRENT_TIMESTAMP + INTERVAL '3 days',  TRUE,  'Demo: Flash Tech Deal'),
        ('9780714832470', 15.00, CURRENT_TIMESTAMP - INTERVAL '1 day',  CURRENT_TIMESTAMP + INTERVAL '5 days',  TRUE,  'Demo: Weekend Art Offer'),
        ('9789770915226', 25.00, CURRENT_TIMESTAMP - INTERVAL '12 hours', CURRENT_TIMESTAMP + INTERVAL '2 days', TRUE, 'Demo: Limited Literary Deal'),
        -- Active Today's Deal (no countdown, open-ended or longer window)
        ('9781501121470', 10.00, CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP + INTERVAL '14 days', FALSE, 'Demo: Reader Spotlight'),
        ('9780134685991', 15.00, CURRENT_TIMESTAMP - INTERVAL '2 days', NULL,                                   FALSE, 'Demo: Developer Pick'),
        -- Expired offer (must NOT appear on public homepage)
        ('0131103628',    30.00, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '2 days', TRUE,  'Demo: Expired Offer'),
        -- Upcoming offer (must NOT appear on public homepage yet)
        ('9781631492228', 20.00, CURRENT_TIMESTAMP + INTERVAL '3 days',  CURRENT_TIMESTAMP + INTERVAL '10 days', TRUE, 'Demo: Upcoming Offer')
) AS v(isbn, discount_percent, starts_at, ends_at, is_limited_time, label)
WHERE NOT EXISTS (SELECT 1 FROM book_offers);

COMMIT;
