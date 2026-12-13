import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getTextDir, isArabicText } from '../utils/bidi';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function BookDetailsPage() {
  const { isbn } = useParams();
  const { user, isAdmin, isCustomer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [cartError, setCartError] = useState('');
  const [cartSuccess, setCartSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadBook() {
      setLoading(true);
      setError('');
      setCartError('');
      setCartSuccess('');

      try {
        const data = await api.get(`/books/${encodeURIComponent(isbn || '')}`);
        if (!cancelled) {
          setBook(data.book);
          setQuantity(1);
        }
      } catch (err) {
        if (!cancelled) {
          setBook(null);
          setError(err instanceof Error ? err.message : 'Failed to load book details.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadBook();
    return () => {
      cancelled = true;
    };
  }, [isbn]);

  async function handleAddToCart(event) {
    event.preventDefault();
    setCartError('');
    setCartSuccess('');

    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (!isCustomer) return;

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      setCartError('Quantity must be at least 1.');
      return;
    }

    setAdding(true);
    try {
      await api.post('/cart/items', { isbn: book.isbn, quantity: qty });
      setCartSuccess(`Added ${qty} ${qty === 1 ? 'copy' : 'copies'} to your cart.`);
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Failed to add book to cart.');
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading book details..." />;
  }

  if (error || !book) {
    return (
      <section className="card">
        <h1>Book Unavailable</h1>
        <ErrorMessage message={error || 'Book not found.'} />
        <Link to="/" className="btn-outline">
          Back to Catalog
        </Link>
      </section>
    );
  }

  const inStock = book.stockQuantity > 0;
  const authorNames = book.authors.map((a) => a.name).join(', ');

  return (
    <div className="stack">
      <div>
        <Link to="/" className="back-link">
          &larr; Back to Books Catalog
        </Link>
      </div>

      <section className="card book-details-layout">
        <div className="book-details-media">
          <BookCover
            src={book.coverImageUrl}
            title={book.title}
            author={authorNames}
            category={book.category}
            size="large"
          />
        </div>

        <div className="book-details-info">
          <div className="book-card-top">
            <span className="badge">{book.category}</span>
            <span className={inStock ? 'stock-in' : 'stock-out'}>
              {inStock ? `In Stock (${book.stockQuantity} available)` : 'Out of Stock'}
            </span>
          </div>

          <h1 className="details-title" dir={getTextDir(book.title)}>
            {book.title}
          </h1>

          <p className="details-author" dir={getTextDir(authorNames)}>
            {authorNames}
          </p>

          <p className="details-price ltr-value">${book.sellingPrice.toFixed(2)}</p>

          {book.description && (
            <section
              className="book-synopsis"
              dir={getTextDir(book.description)}
              aria-label={isArabicText(book.description) ? 'عن الكتاب' : 'About This Book'}
            >
              <h2 className="book-synopsis-heading">
                {isArabicText(book.description) ? 'عن الكتاب' : 'About This Book'}
              </h2>
              <p className="book-synopsis-text">{book.description}</p>
            </section>
          )}

          <dl className="details-list">
            <div>
              <dt>ISBN</dt>
              <dd className="ltr-value">
                <code>{book.isbn}</code>
              </dd>
            </div>
            <div>
              <dt>Publication Year</dt>
              <dd className="ltr-value">{book.publicationYear}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{book.category}</dd>
            </div>
            <div>
              <dt>Publisher</dt>
              <dd>
                <div dir={getTextDir(book.publisher.name)}>{book.publisher.name}</div>
                <div className="muted" dir={getTextDir(book.publisher.address)}>
                  {book.publisher.address}
                </div>
                {book.publisher.phones?.length > 0 && (
                  <div className="muted ltr-value">
                    {book.publisher.phones.join(' · ')}
                  </div>
                )}
              </dd>
            </div>
          </dl>

          <hr className="divider" />

          {isAdmin ? (
            <p className="muted">Admin accounts cannot use customer shopping cart features.</p>
          ) : (
            <form className="cart-action-form" onSubmit={handleAddToCart}>
              <div className="form-group qty-group">
                <label htmlFor="book-qty">Quantity</label>
                <input
                  id="book-qty"
                  type="number"
                  min="1"
                  max={Math.max(1, book.stockQuantity)}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  disabled={!inStock || adding}
                />
              </div>

              <button type="submit" className="btn-primary" disabled={!inStock || adding}>
                {!inStock
                  ? 'Out of Stock'
                  : adding
                    ? 'Adding...'
                    : user
                      ? 'Add to Cart'
                      : 'Sign in to Add to Cart'}
              </button>
            </form>
          )}

          <ErrorMessage message={cartError} />
          {cartSuccess && (
            <div className="success-box" role="status">
              {cartSuccess} <Link to="/cart">View Cart</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
