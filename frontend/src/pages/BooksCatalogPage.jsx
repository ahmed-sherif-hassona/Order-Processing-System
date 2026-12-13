import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getTextDir } from '../utils/bidi';
import BookCover from '../components/BookCover';
import BookShelfCarousel from '../components/BookShelfCarousel';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CATEGORY_META = [
  { key: 'Art', labelEn: 'Art & Literature', labelAr: 'الأدب والفن' },
  { key: 'History', labelEn: 'History', labelAr: 'التاريخ' },
  { key: 'Science', labelEn: 'Science', labelAr: 'العلوم' },
  { key: 'Religion', labelEn: 'Religion & Thought', labelAr: 'الدين والفكر' },
  { key: 'Geography', labelEn: 'Geography & Travel', labelAr: 'الجغرافيا والرحلات' },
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
  const offersRef = useRef(null);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [homepage, setHomepage] = useState({
    bestSellers: [],
    todaysDeals: [],
    limitedTimeOffers: [],
    newArrivals: [],
    featuredBooks: [],
    categories: [],
  });
  const [homepageLoading, setHomepageLoading] = useState(true);
  const [homepageError, setHomepageError] = useState('');

  const [addingIsbn, setAddingIsbn] = useState('');
  const [cartNotice, setCartNotice] = useState('');
  const [cartError, setCartError] = useState('');

  // Load real PostgreSQL-backed homepage sections
  useEffect(() => {
    let cancelled = false;
    setHomepageLoading(true);
    setHomepageError('');

    api
      .get('/homepage')
      .then((data) => {
        if (!cancelled) {
          setHomepage({
            bestSellers: data.bestSellers || [],
            todaysDeals: data.todaysDeals || [],
            limitedTimeOffers: data.limitedTimeOffers || [],
            newArrivals: data.newArrivals || [],
            featuredBooks: data.featuredBooks || [],
            categories: data.categories || [],
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setHomepageError(err instanceof Error ? err.message : 'Failed to load storefront highlights.');
        }
      })
      .finally(() => {
        if (!cancelled) setHomepageLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load paginated full catalog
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

  function scrollToOffers() {
    if (offersRef.current) {
      offersRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      scrollToCatalog();
    }
  }

  function handleInputChange(event) {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
    scrollToCatalog();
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
  const categoryCountMap = new Map(
    homepage.categories.map((c) => [c.category, c.bookCount])
  );
  const hasOffers = homepage.todaysDeals.length > 0 || homepage.limitedTimeOffers.length > 0;

  return (
    <div className="stack-lg">
      {/* 1. Hero Section */}
      <section className="hero-banner">
        <div className="hero-content">
          <span className="hero-kicker">Online Bookstore &middot; مكتبة إلكترونية</span>
          <h1 className="hero-title">Discover Your Next Favorite Book</h1>
          <p className="hero-subtitle">
            Explore a world of books, discover new authors, and find your next great read.
          </p>
          <p className="hero-subtitle hero-subtitle-ar" dir="rtl">
            اكتشف كتابك القادم — استكشف عالمًا من الكتب، وتعرّف على مؤلفين جدد، واعثر على كتابك المفضل.
          </p>

          <form className="hero-search" onSubmit={handleSearchSubmit}>
            <input
              name="title"
              type="text"
              dir="auto"
              aria-label="Search books by title"
              placeholder="Search by book title..."
              value={filters.title}
              onChange={handleInputChange}
            />
            <button type="submit" className="btn-gold">
              Search Catalog
            </button>
          </form>

          <div className="hero-actions">
            <button type="button" className="btn-gold" onClick={scrollToCatalog}>
              Browse Books
            </button>
            {hasOffers && (
              <button type="button" className="btn-hero-outline" onClick={scrollToOffers}>
                Explore Offers
              </button>
            )}
          </div>
        </div>
      </section>

      {cartNotice && (
        <div className="success-box" role="status">
          {cartNotice} <Link to="/cart">View Cart</Link>
        </div>
      )}
      <ErrorMessage message={cartError || homepageError} />

      {/* Storefront Merchandising Sections (hidden when user actively filters catalog) */}
      {!hasActiveFilter && (
        <>
          {homepageLoading ? (
            <LoadingSpinner message="Loading bookstore highlights..." />
          ) : (
            <>
              {/* 2. Best Sellers (real completed customer orders) */}
              {homepage.bestSellers.length > 0 && (
                <section className="editorial-section">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Ranked by Customer Orders</span>
                      <h2 className="section-heading">Best Sellers</h2>
                    </div>
                    <button type="button" className="btn-outline" onClick={scrollToCatalog}>
                      Explore All Books &rarr;
                    </button>
                  </div>
                  <BookShelfCarousel
                    books={homepage.bestSellers}
                    showRank
                    isAdmin={isAdmin}
                    addingIsbn={addingIsbn}
                    onQuickAdd={handleQuickAddToCart}
                    variant="bestsellers"
                  />
                </section>
              )}

              {/* 3. Today's Deals (active discounts only) */}
              {homepage.todaysDeals.length > 0 && (
                <section ref={offersRef} id="offers" className="editorial-section">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Active Savings</span>
                      <h2 className="section-heading">Today&apos;s Deals</h2>
                    </div>
                    <span className="muted">
                      {homepage.todaysDeals.length}{' '}
                      {homepage.todaysDeals.length === 1 ? 'active offer' : 'active offers'}
                    </span>
                  </div>
                  <BookShelfCarousel
                    books={homepage.todaysDeals}
                    isAdmin={isAdmin}
                    addingIsbn={addingIsbn}
                    onQuickAdd={handleQuickAddToCart}
                    variant="deals"
                  />
                </section>
              )}

              {/* 4. Limited-Time Offers (only when valid future expiration exists) */}
              {homepage.limitedTimeOffers.length > 0 && (
                <section className="editorial-section limited-offers-band">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Ending Soon</span>
                      <h2 className="section-heading">Limited-Time Offers</h2>
                    </div>
                    <span className="muted">Live countdown to offer expiration</span>
                  </div>
                  <BookShelfCarousel
                    books={homepage.limitedTimeOffers}
                    showCountdown
                    isAdmin={isAdmin}
                    addingIsbn={addingIsbn}
                    onQuickAdd={handleQuickAddToCart}
                    variant="limited"
                  />
                </section>
              )}

              {/* 5. New Arrivals (by creation/addition date) */}
              {homepage.newArrivals.length > 0 && (
                <section className="editorial-section">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Recently Added</span>
                      <h2 className="section-heading">New Arrivals</h2>
                    </div>
                    <button type="button" className="btn-outline" onClick={scrollToCatalog}>
                      View Full Catalog &rarr;
                    </button>
                  </div>
                  <BookShelfCarousel
                    books={homepage.newArrivals}
                    isAdmin={isAdmin}
                    addingIsbn={addingIsbn}
                    onQuickAdd={handleQuickAddToCart}
                    variant="arrivals"
                  />
                </section>
              )}

              {/* 6. Featured Books (Admin-managed via database) */}
              {homepage.featuredBooks.length > 0 && (
                <section className="editorial-section">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Editor&apos;s Picks</span>
                      <h2 className="section-heading">Featured Books</h2>
                    </div>
                  </div>
                  <BookShelfCarousel
                    books={homepage.featuredBooks}
                    isAdmin={isAdmin}
                    addingIsbn={addingIsbn}
                    onQuickAdd={handleQuickAddToCart}
                    variant="featured"
                  />
                </section>
              )}
            </>
          )}
        </>
      )}

      {/* 7. Browse Categories */}
      <section className="editorial-section">
        <div className="section-header">
          <div>
            <span className="section-kicker">Browse by Subject</span>
            <h2 className="section-heading">Browse Categories</h2>
          </div>
        </div>
        <div className="category-grid">
          {CATEGORY_META.map((cat) => {
            const active = appliedFilters.category === cat.key;
            const count = categoryCountMap.get(cat.key);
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
                {count !== undefined && (
                  <span className="category-count">
                    {count} {count === 1 ? 'title' : 'titles'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 8. Explore All Books (Full Searchable Catalog) */}
      <section ref={catalogRef} id="catalog" className="stack">
        <div className="card filter-panel">
          <div className="section-header">
            <div>
              <span className="section-kicker">Full Collection</span>
              <h2 className="section-heading">Explore All Books</h2>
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
                {CATEGORY_META.map((cat) => (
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
                placeholder="Search by author name"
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
                placeholder="Search by publisher name"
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

        <ErrorMessage message={error} />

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
