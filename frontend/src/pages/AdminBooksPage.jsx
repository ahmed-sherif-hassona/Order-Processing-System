import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { getTextDir } from '../utils/bidi';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

const EMPTY_FORM = {
  isbn: '',
  title: '',
  publisherId: '',
  publicationYear: '',
  sellingPrice: '',
  category: 'Science',
  stockQuantity: '0',
  minimumStock: '0',
  coverImageUrl: '',
  description: '',
  authorIds: [],
};

export default function AdminBooksPage() {
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [publishers, setPublishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState({ title: '', isbn: '', category: '', author: '', publisher: '' });
  const [appliedSearch, setAppliedSearch] = useState({ title: '', isbn: '', category: '', author: '', publisher: '' });

  const [editingIsbn, setEditingIsbn] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const loadBooks = useCallback(async (criteria) => {
    const params = new URLSearchParams({ page: '1', limit: '100' });
    if (criteria.title.trim()) params.set('title', criteria.title.trim());
    if (criteria.isbn.trim()) params.set('isbn', criteria.isbn.trim());
    if (criteria.category) params.set('category', criteria.category);
    if (criteria.author.trim()) params.set('author', criteria.author.trim());
    if (criteria.publisher.trim()) params.set('publisher', criteria.publisher.trim());

    const data = await api.get(`/books?${params.toString()}`);
    setBooks(data.books || []);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      setLoading(true);
      setError('');
      try {
        const [booksData, authorsData, publishersData] = await Promise.all([
          api.get('/books?page=1&limit=100'),
          api.get('/authors'),
          api.get('/publishers'),
        ]);
        if (!cancelled) {
          setBooks(booksData.books || []);
          setAuthors(authorsData.authors || []);
          setPublishers(publishersData.publishers || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load book management data.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSearchSubmit(event) {
    event.preventDefault();
    setError('');
    setAppliedSearch({ ...search });
    try {
      await loadBooks(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    }
  }

  async function handleClearSearch() {
    const cleared = { title: '', isbn: '', category: '', author: '', publisher: '' };
    setSearch(cleared);
    setAppliedSearch(cleared);
    setError('');
    try {
      await loadBooks(cleared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reload books.');
    }
  }

  function toggleAuthor(authorId) {
    setForm((prev) => {
      const exists = prev.authorIds.includes(authorId);
      return {
        ...prev,
        authorIds: exists
          ? prev.authorIds.filter((id) => id !== authorId)
          : [...prev.authorIds, authorId],
      };
    });
  }

  async function startEdit(isbn) {
    setFormError('');
    setFormSuccess('');
    try {
      const data = await api.get(`/books/${encodeURIComponent(isbn)}`);
      const b = data.book;
      setEditingIsbn(b.isbn);
      setForm({
        isbn: b.isbn,
        title: b.title,
        publisherId: String(b.publisher.publisherId),
        publicationYear: String(b.publicationYear),
        sellingPrice: String(b.sellingPrice),
        category: b.category,
        stockQuantity: String(b.stockQuantity),
        minimumStock: String(b.minimumStock),
        coverImageUrl: b.coverImageUrl || '',
        description: b.description || '',
        authorIds: b.authors.map((a) => a.authorId),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to load book for editing.');
    }
  }

  function resetForm() {
    setEditingIsbn(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormSuccess('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!editingIsbn && !form.isbn.trim()) {
      setFormError('ISBN is required.');
      return;
    }
    if (!form.title.trim() || !form.publisherId || !form.publicationYear || !form.sellingPrice) {
      setFormError('Title, publisher, publication year, and selling price are required.');
      return;
    }
    if (form.authorIds.length === 0) {
      setFormError('Select at least one author.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      publisherId: Number(form.publisherId),
      publicationYear: Number(form.publicationYear),
      sellingPrice: Number(form.sellingPrice),
      category: form.category,
      stockQuantity: Number(form.stockQuantity),
      minimumStock: Number(form.minimumStock),
      coverImageUrl: form.coverImageUrl.trim() || null,
      description: form.description.trim() || null,
      authorIds: form.authorIds,
    };

    setSaving(true);
    try {
      if (editingIsbn) {
        await api.put(`/books/${encodeURIComponent(editingIsbn)}`, payload);
        setFormSuccess(`Book ${editingIsbn} updated successfully.`);
      } else {
        await api.post('/books', { isbn: form.isbn.trim(), ...payload });
        setFormSuccess(`Book ${form.isbn.trim()} created successfully.`);
        setForm(EMPTY_FORM);
      }
      await loadBooks(appliedSearch);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save book.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading books..." />;
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="section-header">
          <div>
            <h1>{editingIsbn ? `Edit Book (${editingIsbn})` : 'Add New Book'}</h1>
            <p className="muted">
              {editingIsbn
                ? 'Update book metadata, stock, minimum threshold, or assigned authors.'
                : 'Create a catalog book with one or more authors and an existing publisher.'}
            </p>
          </div>
          {editingIsbn && (
            <button type="button" className="btn-outline" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <ErrorMessage message={formError} />
        {formSuccess && (
          <div className="success-box" role="status">
            {formSuccess}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="search-grid">
            <div className="form-group">
              <label htmlFor="book-isbn">ISBN (10 or 13 digits)</label>
              <input
                id="book-isbn"
                type="text"
                value={form.isbn}
                onChange={(e) => setForm((p) => ({ ...p, isbn: e.target.value }))}
                disabled={Boolean(editingIsbn) || saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="book-title">Title</label>
              <input
                id="book-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="book-category">Category</label>
              <select
                id="book-category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                disabled={saving}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="book-publisher">Publisher</label>
              <select
                id="book-publisher"
                value={form.publisherId}
                onChange={(e) => setForm((p) => ({ ...p, publisherId: e.target.value }))}
                disabled={saving}
                required
              >
                <option value="">Select publisher...</option>
                {publishers.map((pub) => (
                  <option key={pub.publisherId} value={pub.publisherId}>
                    {pub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="book-year">Publication Year</label>
              <input
                id="book-year"
                type="number"
                value={form.publicationYear}
                onChange={(e) => setForm((p) => ({ ...p, publicationYear: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="book-price">Selling Price ($)</label>
              <input
                id="book-price"
                type="number"
                step="0.01"
                min="0.01"
                value={form.sellingPrice}
                onChange={(e) => setForm((p) => ({ ...p, sellingPrice: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="book-stock">Stock Quantity</label>
              <input
                id="book-stock"
                type="number"
                min="0"
                value={form.stockQuantity}
                onChange={(e) => setForm((p) => ({ ...p, stockQuantity: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="book-min-stock">Minimum Stock Threshold</label>
              <input
                id="book-min-stock"
                type="number"
                min="0"
                value={form.minimumStock}
                onChange={(e) => setForm((p) => ({ ...p, minimumStock: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="book-cover-url">Cover Image URL (optional)</label>
              <input
                id="book-cover-url"
                type="text"
                dir="ltr"
                placeholder="/images/books/... or https://..."
                value={form.coverImageUrl}
                onChange={(e) => setForm((p) => ({ ...p, coverImageUrl: e.target.value }))}
                disabled={saving}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="book-description">Description / Synopsis (optional)</label>
            <textarea
              id="book-description"
              className="book-textarea"
              rows={4}
              maxLength={2000}
              dir="auto"
              placeholder="Write a concise 2–4 sentence description in the book's language..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Authors (select at least one)</label>
            <div className="checkbox-grid">
              {authors.map((author) => (
                <label key={author.authorId} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={form.authorIds.includes(author.authorId)}
                    onChange={() => toggleAuthor(author.authorId)}
                    disabled={saving}
                  />
                  <span>{author.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="action-row">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingIsbn ? 'Save Changes' : 'Create Book'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Catalog Books</h2>
        <ErrorMessage message={error} />

        <form className="search-grid" onSubmit={handleSearchSubmit}>
          <div className="form-group">
            <label htmlFor="adm-search-title">Title</label>
            <input
              id="adm-search-title"
              type="text"
              value={search.title}
              onChange={(e) => setSearch((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label htmlFor="adm-search-isbn">ISBN</label>
            <input
              id="adm-search-isbn"
              type="text"
              value={search.isbn}
              onChange={(e) => setSearch((p) => ({ ...p, isbn: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label htmlFor="adm-search-cat">Category</label>
            <select
              id="adm-search-cat"
              value={search.category}
              onChange={(e) => setSearch((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="adm-search-author">Author</label>
            <input
              id="adm-search-author"
              type="text"
              placeholder="e.g. Ritchie"
              value={search.author}
              onChange={(e) => setSearch((p) => ({ ...p, author: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label htmlFor="adm-search-publisher">Publisher</label>
            <input
              id="adm-search-publisher"
              type="text"
              placeholder="e.g. MIT Press"
              value={search.publisher}
              onChange={(e) => setSearch((p) => ({ ...p, publisher: e.target.value }))}
            />
          </div>
          <div className="search-actions">
            <button type="submit" className="btn-primary">
              Filter
            </button>
            <button type="button" className="btn-outline" onClick={handleClearSearch}>
              Clear
            </button>
          </div>
        </form>

        {books.length === 0 ? (
          <p className="muted meta">No books match the current filter.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cover</th>
                  <th>ISBN</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Authors</th>
                  <th>Publisher</th>
                  <th>Price</th>
                  <th>Stock / Min</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.isbn}>
                    <td>
                      <BookCover
                        src={book.coverImageUrl}
                        title={book.title}
                        size="thumb"
                      />
                    </td>
                    <td className="ltr-value">
                      <code>{book.isbn}</code>
                    </td>
                    <td dir={getTextDir(book.title)}>{book.title}</td>
                    <td>
                      <span className="badge">{book.category}</span>
                    </td>
                    <td dir={getTextDir(book.authors[0] || '')}>{book.authors.join(', ')}</td>
                    <td dir={getTextDir(book.publisherName)}>{book.publisherName}</td>
                    <td className="ltr-value">${book.sellingPrice.toFixed(2)}</td>
                    <td className="ltr-value">
                      {book.stockQuantity} / {book.minimumStock}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => startEdit(book.isbn)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
