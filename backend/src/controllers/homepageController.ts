import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';

interface HomepageBookRow {
  isbn: string;
  title: string;
  publication_year: number;
  selling_price: string;
  category: string;
  stock_quantity: number;
  cover_image_url: string | null;
  description: string | null;
  publisher_name: string;
  authors: string[];
  is_featured: boolean;
  created_at: Date;
  units_sold?: number;
  sales_rank?: number;
  offer_id?: number | null;
  discount_percent?: string | null;
  discounted_price?: string | null;
  offer_starts_at?: Date | null;
  offer_ends_at?: Date | null;
  is_limited_time?: boolean | null;
  offer_label?: string | null;
}

function mapHomepageBook(row: HomepageBookRow) {
  const originalPrice = Number(row.selling_price);
  const discountPercent =
    row.discount_percent !== null && row.discount_percent !== undefined
      ? Number(row.discount_percent)
      : null;
  const discountedPrice =
    row.discounted_price !== null && row.discounted_price !== undefined
      ? Number(row.discounted_price)
      : null;

  return {
    isbn: row.isbn,
    title: row.title,
    publicationYear: row.publication_year,
    sellingPrice: originalPrice,
    originalPrice,
    discountedPrice,
    discountPercent,
    offerId: row.offer_id ?? null,
    offerStartsAt: row.offer_starts_at ?? null,
    offerEndsAt: row.offer_ends_at ?? null,
    isLimitedTime: Boolean(row.is_limited_time),
    offerLabel: row.offer_label ?? null,
    category: row.category,
    stockQuantity: row.stock_quantity,
    coverImageUrl: row.cover_image_url ?? null,
    description: row.description ?? null,
    publisherName: row.publisher_name,
    authors: Array.isArray(row.authors) ? row.authors : [],
    isFeatured: Boolean(row.is_featured),
    createdAt: row.created_at,
    ...(row.units_sold !== undefined ? { unitsSold: Number(row.units_sold) } : {}),
    ...(row.sales_rank !== undefined ? { salesRank: Number(row.sales_rank) } : {}),
  };
}

// Reusable CTE for highest currently active discount per book
const ACTIVE_OFFER_CTE = `
  active_offers AS (
    SELECT DISTINCT ON (o.isbn)
      o.offer_id,
      o.isbn,
      o.discount_percent,
      o.starts_at AS offer_starts_at,
      o.ends_at AS offer_ends_at,
      o.is_limited_time,
      o.label AS offer_label
    FROM book_offers o
    WHERE o.starts_at <= CURRENT_TIMESTAMP
      AND (o.ends_at IS NULL OR o.ends_at > CURRENT_TIMESTAMP)
    ORDER BY o.isbn, o.discount_percent DESC, o.ends_at ASC NULLS LAST, o.offer_id ASC
  ),
  book_authors_agg AS (
    SELECT
      ba.isbn,
      ARRAY_AGG(a.name ORDER BY a.name ASC, a.author_id ASC) AS authors
    FROM book_authors ba
    JOIN authors a ON a.author_id = ba.author_id
    GROUP BY ba.isbn
  )
`;

export async function getHomepageData(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      bestSellersRes,
      todaysDealsRes,
      limitedTimeRes,
      newArrivalsRes,
      featuredRes,
      categoriesRes,
    ] = await Promise.all([
      // 1. Best Sellers from completed (Validated) customer orders
      pool.query<HomepageBookRow>(`
        WITH ${ACTIVE_OFFER_CTE},
        sales AS (
          SELECT
            oi.isbn,
            SUM(oi.quantity)::INTEGER AS units_sold
          FROM order_items oi
          JOIN customer_orders co ON co.order_id = oi.order_id
          WHERE co.payment_status = 'Validated'
          GROUP BY oi.isbn
        )
        SELECT
          b.isbn,
          b.title,
          b.publication_year,
          b.selling_price,
          b.category,
          b.stock_quantity,
          b.cover_image_url,
          b.description,
          b.is_featured,
          b.created_at,
          p.name AS publisher_name,
          COALESCE(ba.authors, ARRAY[]::TEXT[]) AS authors,
          s.units_sold,
          ROW_NUMBER() OVER (ORDER BY s.units_sold DESC, b.isbn ASC)::INTEGER AS sales_rank,
          ao.offer_id,
          ao.discount_percent,
          CASE WHEN ao.discount_percent IS NOT NULL
            THEN ROUND(b.selling_price * (1 - ao.discount_percent / 100.0), 2)
            ELSE NULL
          END AS discounted_price,
          ao.offer_starts_at,
          ao.offer_ends_at,
          ao.is_limited_time,
          ao.offer_label
        FROM sales s
        JOIN books b ON b.isbn = s.isbn
        JOIN publishers p ON p.publisher_id = b.publisher_id
        LEFT JOIN book_authors_agg ba ON ba.isbn = b.isbn
        LEFT JOIN active_offers ao ON ao.isbn = b.isbn
        ORDER BY s.units_sold DESC, b.isbn ASC
        LIMIT 8
      `),

      // 2. Today's Deals (all currently active discounts)
      pool.query<HomepageBookRow>(`
        WITH ${ACTIVE_OFFER_CTE}
        SELECT
          b.isbn,
          b.title,
          b.publication_year,
          b.selling_price,
          b.category,
          b.stock_quantity,
          b.cover_image_url,
          b.description,
          b.is_featured,
          b.created_at,
          p.name AS publisher_name,
          COALESCE(ba.authors, ARRAY[]::TEXT[]) AS authors,
          ao.offer_id,
          ao.discount_percent,
          ROUND(b.selling_price * (1 - ao.discount_percent / 100.0), 2) AS discounted_price,
          ao.offer_starts_at,
          ao.offer_ends_at,
          ao.is_limited_time,
          ao.offer_label
        FROM active_offers ao
        JOIN books b ON b.isbn = ao.isbn
        JOIN publishers p ON p.publisher_id = b.publisher_id
        LEFT JOIN book_authors_agg ba ON ba.isbn = b.isbn
        ORDER BY ao.discount_percent DESC, ao.offer_ends_at ASC NULLS LAST, b.isbn ASC
        LIMIT 12
      `),

      // 3. Limited-Time Offers (genuinely time-limited with valid future ends_at)
      pool.query<HomepageBookRow>(`
        WITH book_authors_agg AS (
          SELECT
            ba.isbn,
            ARRAY_AGG(a.name ORDER BY a.name ASC, a.author_id ASC) AS authors
          FROM book_authors ba
          JOIN authors a ON a.author_id = ba.author_id
          GROUP BY ba.isbn
        )
        SELECT DISTINCT ON (b.isbn)
          b.isbn,
          b.title,
          b.publication_year,
          b.selling_price,
          b.category,
          b.stock_quantity,
          b.cover_image_url,
          b.description,
          b.is_featured,
          b.created_at,
          p.name AS publisher_name,
          COALESCE(ba.authors, ARRAY[]::TEXT[]) AS authors,
          o.offer_id,
          o.discount_percent,
          ROUND(b.selling_price * (1 - o.discount_percent / 100.0), 2) AS discounted_price,
          o.starts_at AS offer_starts_at,
          o.ends_at AS offer_ends_at,
          o.is_limited_time,
          o.label AS offer_label
        FROM book_offers o
        JOIN books b ON b.isbn = o.isbn
        JOIN publishers p ON p.publisher_id = b.publisher_id
        LEFT JOIN book_authors_agg ba ON ba.isbn = b.isbn
        WHERE o.is_limited_time = TRUE
          AND o.starts_at <= CURRENT_TIMESTAMP
          AND o.ends_at IS NOT NULL
          AND o.ends_at > CURRENT_TIMESTAMP
        ORDER BY b.isbn, o.ends_at ASC, o.discount_percent DESC
      `),

      // 4. New Arrivals (by creation/addition date, then publication year)
      pool.query<HomepageBookRow>(`
        WITH ${ACTIVE_OFFER_CTE}
        SELECT
          b.isbn,
          b.title,
          b.publication_year,
          b.selling_price,
          b.category,
          b.stock_quantity,
          b.cover_image_url,
          b.description,
          b.is_featured,
          b.created_at,
          p.name AS publisher_name,
          COALESCE(ba.authors, ARRAY[]::TEXT[]) AS authors,
          ao.offer_id,
          ao.discount_percent,
          CASE WHEN ao.discount_percent IS NOT NULL
            THEN ROUND(b.selling_price * (1 - ao.discount_percent / 100.0), 2)
            ELSE NULL
          END AS discounted_price,
          ao.offer_starts_at,
          ao.offer_ends_at,
          ao.is_limited_time,
          ao.offer_label
        FROM books b
        JOIN publishers p ON p.publisher_id = b.publisher_id
        LEFT JOIN book_authors_agg ba ON ba.isbn = b.isbn
        LEFT JOIN active_offers ao ON ao.isbn = b.isbn
        ORDER BY b.created_at DESC, b.publication_year DESC, b.isbn ASC
        LIMIT 8
      `),

      // 5. Featured Books (managed by Admin via books.is_featured)
      pool.query<HomepageBookRow>(`
        WITH ${ACTIVE_OFFER_CTE}
        SELECT
          b.isbn,
          b.title,
          b.publication_year,
          b.selling_price,
          b.category,
          b.stock_quantity,
          b.cover_image_url,
          b.description,
          b.is_featured,
          b.created_at,
          p.name AS publisher_name,
          COALESCE(ba.authors, ARRAY[]::TEXT[]) AS authors,
          ao.offer_id,
          ao.discount_percent,
          CASE WHEN ao.discount_percent IS NOT NULL
            THEN ROUND(b.selling_price * (1 - ao.discount_percent / 100.0), 2)
            ELSE NULL
          END AS discounted_price,
          ao.offer_starts_at,
          ao.offer_ends_at,
          ao.is_limited_time,
          ao.offer_label
        FROM books b
        JOIN publishers p ON p.publisher_id = b.publisher_id
        LEFT JOIN book_authors_agg ba ON ba.isbn = b.isbn
        LEFT JOIN active_offers ao ON ao.isbn = b.isbn
        WHERE b.is_featured = TRUE
        ORDER BY b.created_at DESC, b.title ASC
        LIMIT 8
      `),

      // 6. Browse Categories with real counts
      pool.query<{ category: string; book_count: number }>(`
        SELECT category, COUNT(*)::INTEGER AS book_count
        FROM books
        GROUP BY category
        ORDER BY category ASC
      `),
    ]);

    const limitedTimeOffers = limitedTimeRes.rows
      .map(mapHomepageBook)
      .sort((a, b) => {
        const ta = a.offerEndsAt ? new Date(a.offerEndsAt).getTime() : Infinity;
        const tb = b.offerEndsAt ? new Date(b.offerEndsAt).getTime() : Infinity;
        return ta - tb;
      })
      .slice(0, 6);

    res.status(200).json({
      bestSellers: bestSellersRes.rows.map(mapHomepageBook),
      todaysDeals: todaysDealsRes.rows.map(mapHomepageBook),
      limitedTimeOffers,
      newArrivals: newArrivalsRes.rows.map(mapHomepageBook),
      featuredBooks: featuredRes.rows.map(mapHomepageBook),
      categories: categoriesRes.rows.map((r) => ({
        category: r.category,
        bookCount: r.book_count,
      })),
    });
  } catch (err) {
    next(err);
  }
}
