import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BookCover from './BookCover';
import { getTextDir } from '../utils/bidi';

function formatRemaining(endsAt, nowMs) {
  if (!endsAt) return null;
  const diff = new Date(endsAt).getTime() - nowMs;
  if (!Number.isFinite(diff) || diff <= 0) return null;

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = (n) => String(n).padStart(2, '0');
  return days > 0
    ? `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`
    : `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

export default function BookShelfCarousel({
  books,
  showRank = false,
  showCountdown = false,
  isAdmin = false,
  addingIsbn = '',
  onQuickAdd,
  variant = 'default',
}) {
  const trackRef = useRef(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!showCountdown) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [showCountdown]);

  function scrollShelf(direction) {
    const el = trackRef.current;
    if (!el) return;
    const amount = Math.max(260, el.clientWidth * 0.75);
    el.scrollBy({ left: direction * amount, behavior: 'smooth' });
  }

  return (
    <div className="carousel-shell">
      <button
        type="button"
        className="carousel-btn carousel-btn-prev"
        aria-label="Scroll left"
        onClick={() => scrollShelf(-1)}
      >
        &lsaquo;
      </button>

      <div ref={trackRef} className="carousel-track">
        {books.map((book) => {
          const authorText = book.authors?.length ? book.authors.join(', ') : 'Unknown';
          const hasDiscount =
            book.discountPercent !== null &&
            book.discountPercent !== undefined &&
            book.discountedPrice !== null &&
            book.discountedPrice !== undefined;
          const remaining = showCountdown ? formatRemaining(book.offerEndsAt, nowMs) : null;
          const inStock = book.stockQuantity > 0;

          return (
            <article
              key={`${variant}-${book.isbn}-${book.offerId ?? 'base'}`}
              className={`book-card carousel-card ${variant === 'limited' ? 'limited-offer-card' : ''}`}
            >
              <Link to={`/books/${book.isbn}`} className="book-cover-link cover-badge-wrap">
                <BookCover
                  src={book.coverImageUrl}
                  title={book.title}
                  author={authorText}
                  category={book.category}
                />
                {showRank && book.salesRank && (
                  <span className="rank-badge" aria-label={`Rank ${book.salesRank}`}>
                    #{book.salesRank}
                  </span>
                )}
                {hasDiscount && (
                  <span className="discount-badge">
                    -{Math.round(book.discountPercent)}%
                  </span>
                )}
              </Link>

              <div className="book-card-body">
                <div className="book-card-top">
                  <span className="badge">{book.category}</span>
                  {showRank && book.unitsSold > 0 && (
                    <span className="sold-pill">{book.unitsSold} sold</span>
                  )}
                  {!showRank && book.offerLabel && (
                    <span className="offer-label-pill">{book.offerLabel}</span>
                  )}
                </div>

                <h3 className="book-title" dir={getTextDir(book.title)}>
                  <Link to={`/books/${book.isbn}`}>{book.title}</Link>
                </h3>

                <p className="book-author" dir={getTextDir(authorText)}>
                  {authorText}
                </p>

                {remaining && (
                  <div className="countdown-bar ltr-value" role="timer">
                    Ends in <strong>{remaining}</strong>
                  </div>
                )}

                {!showCountdown && hasDiscount && book.offerEndsAt && (
                  <p className="offer-expiry">
                    Ends {new Date(book.offerEndsAt).toLocaleDateString()}
                  </p>
                )}

                <div className="book-card-footer">
                  <div className="price-stack ltr-value">
                    {hasDiscount ? (
                      <>
                        <span className="book-price book-price-sale">
                          ${book.discountedPrice.toFixed(2)}
                        </span>
                        <span className="book-price-original">
                          ${book.originalPrice.toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className="book-price">${book.sellingPrice.toFixed(2)}</span>
                    )}
                  </div>

                  {!isAdmin && onQuickAdd ? (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      disabled={!inStock || addingIsbn === book.isbn}
                      onClick={() => onQuickAdd(book)}
                    >
                      {!inStock
                        ? 'Sold Out'
                        : addingIsbn === book.isbn
                          ? 'Adding...'
                          : 'Add to Cart'}
                    </button>
                  ) : (
                    <Link to={`/books/${book.isbn}`} className="text-link">
                      Details &rarr;
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <button
        type="button"
        className="carousel-btn carousel-btn-next"
        aria-label="Scroll right"
        onClick={() => scrollShelf(1)}
      >
        &rsaquo;
      </button>
    </div>
  );
}
