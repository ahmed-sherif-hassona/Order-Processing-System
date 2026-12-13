import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getTextDir } from '../utils/bidi';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CATEGORIES = [
  { key: 'Art', labelEn: 'Art & Literature', labelAr: 'الأدب والفن' },
  { key: 'History', labelEn: 'History', labelAr: 'التاريخ' },
  { key: 'Science', labelEn: 'Science', labelAr: 'العلوم' },
  { key: 'Religion', labelEn: 'Religion & Thought', labelAr: 'الدين والفكر' },
  { key: 'Geography', labelEn: 'Geography & Travel', labelAr: 'الجغرافيا والرحلات' },
];

const FEATURED_AUTHORS = [
  'نجيب محفوظ',
  'Mary Beard',
  'Ernst Gombrich',
  'Thomas H. Cormen',
  'Brian W. Kernighan',
];

const PAGE_LIMIT = 8;

const EMPTY_FILTERS = {
  isbn: '',
  title: '',
  category: '',
  author: '',
  publisher: '',
};

export default function BooksCatalogPage() {
  const { user, isAdmin, isCustomer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const catalogRef = useRef(null);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [featuredMahfouz, setFeaturedMahfouz] = useState([]);
  const [addingIsbn, setAddingIsbn] = useState('');
  const [cartNotice, setCartNotice] = useState('');
  const [cartError, setCartError] = useState('');

  // Load featured Naguib Mahfouz Arabic editions (live from database)
  useEffect(() => {
    let cancelled = false;
    api
      .get(`/books?author=${encodeURIComponent('نجيب محفوظ')}&page=1&limit=12`)
      .then((data) => {
        if (!cancelled) {
          const all = data.books || [];
          const withCovers = all.filter((b) => Boolean(b.coverImageUrl));
          setFeaturedMahfouz((withCovers.length >= 4 ? withCovers : all).slice(0, 4));
        }
      })
      .catch(() => {
        if (!cancelled) setFeaturedMahfouz([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load paginated catalog books
  useEffect(() => {
    let cancelled = false;

    async function loadBooks() {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', String(PAGE_LIMIT));

        if (appliedFilters.isbn.trim()) params.set('isbn', appliedFilters.isbn.trim());
        if (appliedFilters.title.trim()) params.set('title', appliedFilters.title.trim());
        if (appliedFilters.category) params.set('category', appliedFilters.category);
        if (appliedFilters.author.trim()) params.set('author', appliedFilters.author.trim());
        if (appliedFilters.publisher.trim()) params.set('publisher', appliedFilters.publisher.trim());

        const data = await api.get(`/books?${params.toString()}`);
        if (!cancelled) {
          setBooks(data.books || []);
          setPagination(data.pagination || { page, limit: PAGE_LIMIT, total: 0, totalPages: 0 });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load books.');
          setBooks([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadBooks();
    return () => {
      cancelled = true;
    };
  }, [appliedFilters, page]);

  function scrollToCatalog() {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleInputChange(event) {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  }

  function applyQuickFilter(partial) {
    const next = { ...EMPTY_FILTERS, ...partial };
    setFilters(next);
    setAppliedFilters(next);
    setPage(1);
    scrollToCatalog();
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  }

  async function handleQuickAddToCart(book) {
    setCartNotice('');
    setCartError('');

    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!isCustomer) return;

    setAddingIsbn(book.isbn);
    try {
      await api.post('/cart/items', { isbn: book.isbn, quantity: 1 });
      setCartNotice(`Added "${book.title}" to your cart.`);
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Failed to add book to cart.');
    } finally {
      setAddingIsbn('');
    }
  }

  const hasActiveFilter = Object.values(appliedFilters).some((v) => v.trim() !== '');

  return (
    <div className="stack-lg">
      {/* Editorial Bookstore Hero */}
      <section className="hero-banner">
        <div className="hero-content">
          <span className="hero-kicker">Curated Arabic &amp; World Literature</span>
          <h1 className="hero-title">
            Discover Timeless Books &amp; the Arabic Works of{' '}
            <span className="hero-accent" dir="rtl">
              نجيب محفوظ
            </span>
          </h1>
          <p className="hero-subtitle" dir="rtl">
            تشكيلة مختارة من روايات أديب نوبل نجيب محفوظ بالطبعات العربية، إلى جانب كتب العلوم والفنون والتاريخ والجغرافيا.
          </p>

          <form className="hero-search" onSubmit={handleSearchSubmit}>
            <input
              name="title"
              type="text"
              aria-label="Search books by title"
              placeholder="Search by book title (e.g. بين القصرين or Algorithms)..."
              value={filters.title}
              onChange={handleInputChange}
            />
            <button type="submit" className="btn-gold">
              Search Catalog
            </button>
          </form>

          <div className="hero-quick-links">
            <button
              type="button"
              className="hero-pill"
              onClick={() => applyQuickFilter({ author: 'نجيب محفوظ' })}
            >
              <span dir="rtl">مجموعة نجيب محفوظ</span>
            </button>
            <button
              type="button"
              className="hero-pill"
              onClick={() => applyQuickFilter({ category: 'History' })}
            >
              History
            </button>
            <button
              type="button"
              className="hero-pill"
              onClick={() => applyQuickFilter({ category: 'Art' })}
            >
              Art &amp; Literature
            </button>
            <button
              type="button"
              className="hero-pill"
              onClick={() => applyQuickFilter({ category: 'Science' })}
            >
              Science
            </button>
          </div>
        </div>
      </section>

      {/* Featured Naguib Mahfouz Arabic Shelf */}
      {featuredMahfouz.length > 0 && !hasActiveFilter && (
        <section className="editorial-section">
          <div className="section-header">
            <div>
              <span className="section-kicker">Featured Arabic Collection</span>
              <h2 className="section-heading" dir="rtl">
                أبرز روايات نجيب محفوظ
              </h2>
            </div>
            <button
              type="button"
              className="btn-outline"
              onClick={() => applyQuickFilter({ author: 'نجيب محفوظ' })}
            >
              Browse All Naguib Mahfouz &rarr;
            </button>
          </div>

          <div className="featured-grid">
            {featuredMahfouz.map((book) => (
              <article key={book.isbn} className="book-card featured-card">
                <Link to={`/books/${book.isbn}`} className="book-cover-link">
                  <BookCover
                    src={book.coverImageUrl}
                    title={book.title}
                    author={book.authors.join(', ')}
                    category={book.category}
                  />
                </Link>
                <div className="book-card-body">
                  <span className="badge">{book.category}</span>
                  <h3 className="book-title" dir={getTextDir(book.title)}>
                    <Link to={`/books/${book.isbn}`}>{book.title}</Link>
                  </h3>
                  <p className="book-author" dir={getTextDir(book.authors[0] || '')}>
                    {book.authors.join(', ')}
                  </p>
                  <div className="book-card-footer">
                    <span className="book-price ltr-value">${book.sellingPrice.toFixed(2)}</span>
                    <Link to={`/books/${book.isbn}`} className="text-link">
                      Details &rarr;
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Categories Section */}
      <section className="editorial-section">
        <div className="section-header">
          <div>
            <span className="section-kicker">Browse by Subject</span>
            <h2 className="section-heading">Categories</h2>
          </div>
        </div>
        <div className="category-grid">
          {CATEGORIES.map((cat) => {
            const active = appliedFilters.category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                className={`category-tile ${active ? 'category-tile-active' : ''}`}
                onClick={() => applyQuickFilter({ category: active ? '' : cat.key })}
              >
                <span className="category-en">{cat.labelEn}</span>
                <span className="category-ar" dir="rtl">
                  {cat.labelAr}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Authors */}
      <section className="authors-strip">
        <span className="authors-strip-label">Featured Authors:</span>
        <div className="authors-strip-list">
          {FEATURED_AUTHORS.map((authorName) => {
            const active = appliedFilters.author === authorName;
            return (
              <button
                key={authorName}
                type="button"
                dir={getTextDir(authorName)}
                className={`author-chip ${active ? 'author-chip-active' : ''}`}
                onClick={() => applyQuickFilter({ author: active ? '' : authorName })}
              >
                {authorName}
              </button>
            );
          })}
        </div>
      </section>

      {/* Full Searchable Catalog */}
      <section ref={catalogRef} className="stack">
        <div className="card filter-panel">
          <div className="section-header">
            <div>
              <span className="section-kicker">Full Collection</span>
              <h2 className="section-heading">Books Catalog</h2>
            </div>
            {!loading && !error && (
              <span className="result-count">
                {pagination.total} {pagination.total === 1 ? 'book' : 'books'}
              </span>
            )}
          </div>

          <form className="search-grid" onSubmit={handleSearchSubmit}>
            <div className="form-group">
              <label htmlFor="search-title">Title</label>
              <input
                id="search-title"
                name="title"
                type="text"
                dir="auto"
                placeholder="Arabic or English title"
                value={filters.title}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="search-isbn">ISBN</label>
              <input
                id="search-isbn"
                name="isbn"
                type="text"
                dir="ltr"
                placeholder="ISBN-10 or ISBN-13"
                value={filters.isbn}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="search-category">Category</label>
              <select
                id="search-category"
                name="category"
                value={filters.category}
                onChange={handleInputChange}
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.key}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="search-author">Author</label>
              <input
                id="search-author"
                name="author"
                type="text"
                dir="auto"
                placeholder="e.g. نجيب محفوظ or Ritchie"
                value={filters.author}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="search-publisher">Publisher</label>
              <input
                id="search-publisher"
                name="publisher"
                type="text"
                dir="auto"
                placeholder="e.g. دار الشروق or MIT Press"
                value={filters.publisher}
                onChange={handleInputChange}
              />
            </div>

            <div className="search-actions">
              <button type="submit" className="btn-primary">
                Apply Filters
              </button>
              <button type="button" className="btn-outline" onClick={handleReset}>
                Reset
              </button>
            </div>
          </form>
        </div>

        <ErrorMessage message={error || cartError} />
        {cartNotice && (
          <div className="success-box" role="status">
            {cartNotice} <Link to="/cart">View Cart</Link>
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Loading books..." />
        ) : books.length === 0 ? (
          <section className="card empty-state">
            <h2>No books found</h2>
            <p className="muted">Try adjusting your search criteria or resetting the filters.</p>
          </section>
        ) : (
          <>
            <div className="book-grid">
              {books.map((book) => {
                const inStock = book.stockQuantity > 0;
                const authorText = book.authors.length > 0 ? book.authors.join(', ') : 'Unknown';

                return (
                  <article key={book.isbn} className="book-card">
                    <Link to={`/books/${book.isbn}`} className="book-cover-link">
                      <BookCover
                        src={book.coverImageUrl}
                        title={book.title}
                        author={authorText}
                        category={book.category}
                      />
                    </Link>

                    <div className="book-card-body">
                      <div className="book-card-top">
                        <span className="badge">{book.category}</span>
                        <span className={inStock ? 'stock-in' : 'stock-out'}>
                          {inStock ? `In Stock (${book.stockQuantity})` : 'Out of Stock'}
                        </span>
                      </div>

                      <h3 className="book-title" dir={getTextDir(book.title)}>
                        <Link to={`/books/${book.isbn}`}>{book.title}</Link>
                      </h3>

                      <p className="book-author" dir={getTextDir(authorText)}>
                        {authorText}
                      </p>

                      <p className="book-meta" dir={getTextDir(book.publisherName)}>
                        {book.publisherName}
                      </p>

                      <p className="book-isbn ltr-value">ISBN: {book.isbn}</p>

                      <div className="book-card-footer">
                        <span className="book-price ltr-value">
                          ${book.sellingPrice.toFixed(2)}
                        </span>

                        {!isAdmin && (
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            disabled={!inStock || addingIsbn === book.isbn}
                            onClick={() => handleQuickAddToCart(book)}
                          >
                            {!inStock
                              ? 'Sold Out'
                              : addingIsbn === book.isbn
                                ? 'Adding...'
                                : 'Add to Cart'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <nav className="pagination" aria-label="Catalog pagination">
                <button
                  type="button"
                  className="btn-outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  &larr; Previous
                </button>
                <span className="muted">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn-outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next &rarr;
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
