import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];
const PAGE_LIMIT = 6;

const EMPTY_FILTERS = {
  isbn: '',
  title: '',
  category: '',
  author: '',
  publisher: '',
};

export default function BooksCatalogPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  function handleInputChange(event) {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="section-header">
          <div>
            <h1>Books Catalog</h1>
            <p className="muted">Browse and search available titles by ISBN, title, category, author, or publisher.</p>
          </div>
          {!loading && !error && (
            <span className="muted">{pagination.total} {pagination.total === 1 ? 'book' : 'books'} found</span>
          )}
        </div>

        <form className="search-grid" onSubmit={handleSearchSubmit}>
          <div className="form-group">
            <label htmlFor="search-title">Title</label>
            <input
              id="search-title"
              name="title"
              type="text"
              placeholder="e.g. Algorithms"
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
                <option key={cat} value={cat}>
                  {cat}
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
              placeholder="e.g. Ritchie"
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
              placeholder="e.g. MIT Press"
              value={filters.publisher}
              onChange={handleInputChange}
            />
          </div>

          <div className="search-actions">
            <button type="submit" className="btn-primary">
              Search
            </button>
            <button type="button" className="btn-outline" onClick={handleReset}>
              Clear
            </button>
          </div>
        </form>
      </section>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading books..." />
      ) : books.length === 0 ? (
        <section className="card empty-state">
          <h2>No books found</h2>
          <p className="muted">Try adjusting your search criteria or clearing the filters.</p>
        </section>
      ) : (
        <>
          <div className="book-grid">
            {books.map((book) => {
              const inStock = book.stockQuantity > 0;
              return (
                <article key={book.isbn} className="card book-card">
                  <div className="book-card-top">
                    <span className="badge">{book.category}</span>
                    <span className={inStock ? 'stock-in' : 'stock-out'}>
                      {inStock ? `In stock (${book.stockQuantity})` : 'Out of stock'}
                    </span>
                  </div>

                  <h2 className="book-title">
                    <Link to={`/books/${book.isbn}`}>{book.title}</Link>
                  </h2>

                  <p className="book-meta">
                    <strong>Author(s):</strong> {book.authors.length > 0 ? book.authors.join(', ') : 'Unknown'}
                  </p>
                  <p className="book-meta">
                    <strong>Publisher:</strong> {book.publisherName}
                  </p>
                  <p className="book-meta">
                    <strong>ISBN:</strong> <code>{book.isbn}</code>
                  </p>

                  <div className="book-card-footer">
                    <span className="book-price">${book.sellingPrice.toFixed(2)}</span>
                    <Link to={`/books/${book.isbn}`} className="btn-outline">
                      View Details
                    </Link>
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
                Previous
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
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
