import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { getTextDir } from '../utils/bidi';

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const EMPTY_FORM = {
  isbn: '',
  discountPercent: '15',
  startsAt: toDatetimeLocalValue(new Date().toISOString()),
  endsAt: '',
  isLimitedTime: false,
  label: '',
};

export default function AdminOffersPage() {
  const [offers, setOffers] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [togglingIsbn, setTogglingIsbn] = useState('');
  const [editingOfferId, setEditingOfferId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [offersData, booksData] = await Promise.all([
        api.get('/admin/offers'),
        api.get('/admin/featured-books'),
      ]);
      setOffers(offersData.offers || []);
      setBooks(booksData.books || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load offers and featured books.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function startEdit(offer) {
    setEditingOfferId(offer.offerId);
    setNotice('');
    setError('');
    setForm({
      isbn: offer.isbn,
      discountPercent: String(offer.discountPercent),
      startsAt: toDatetimeLocalValue(offer.startsAt),
      endsAt: toDatetimeLocalValue(offer.endsAt),
      isLimitedTime: Boolean(offer.isLimitedTime),
      label: offer.label || '',
    });
  }

  function resetForm() {
    setEditingOfferId(null);
    setForm({
      ...EMPTY_FORM,
      startsAt: toDatetimeLocalValue(new Date().toISOString()),
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!form.isbn) {
      setError('Please select a book.');
      return;
    }

    const discountPercent = Number(form.discountPercent);
    if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent >= 100) {
      setError('Discount percent must be between 1 and 99.');
      return;
    }

    if (form.isLimitedTime && !form.endsAt) {
      setError('Limited-time offers require an end date and time.');
      return;
    }

    const payload = {
      isbn: form.isbn,
      discountPercent,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : new Date().toISOString(),
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      isLimitedTime: form.isLimitedTime,
      label: form.label.trim() || null,
    };

    setSubmitting(true);
    try {
      if (editingOfferId) {
        await api.put(`/admin/offers/${editingOfferId}`, payload);
        setNotice(`Offer #${editingOfferId} updated successfully.`);
      } else {
        await api.post('/admin/offers', payload);
        setNotice('Offer created successfully.');
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save offer.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteOffer(offerId) {
    setError('');
    setNotice('');
    try {
      await api.delete(`/admin/offers/${offerId}`);
      setNotice(`Offer #${offerId} removed.`);
      if (editingOfferId === offerId) resetForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete offer.');
    }
  }

  async function handleToggleFeatured(book) {
    setError('');
    setNotice('');
    setTogglingIsbn(book.isbn);
    try {
      await api.put(`/admin/books/${encodeURIComponent(book.isbn)}/featured`, {
        isFeatured: !book.isFeatured,
      });
      setNotice(
        !book.isFeatured
          ? `"${book.title}" added to Featured Books.`
          : `"${book.title}" removed from Featured Books.`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update featured status.');
    } finally {
      setTogglingIsbn('');
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading offers and featured books..." />;
  }

  return (
    <div className="stack">
      <section className="card">
        <h1>Offers &amp; Featured Books</h1>
        <p className="muted">
          Manage time-bounded discounts for Today&apos;s Deals and Limited-Time Offers, and select
          which books appear in the homepage Featured Books shelf.
        </p>

        <ErrorMessage message={error} />
        {notice && (
          <div className="success-box" role="status">
            {notice}
          </div>
        )}

        <form className="stack" onSubmit={handleSubmit}>
          <h2>{editingOfferId ? `Edit Offer #${editingOfferId}` : 'Create Book Offer'}</h2>

          <div className="search-grid">
            <div className="form-group">
              <label htmlFor="offer-isbn">Book</label>
              <select
                id="offer-isbn"
                name="isbn"
                value={form.isbn}
                onChange={handleChange}
                required
              >
                <option value="">Select a book...</option>
                {books.map((b) => (
                  <option key={b.isbn} value={b.isbn}>
                    {b.title} ({b.isbn}) — ${b.sellingPrice.toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="offer-discount">Discount (%)</label>
              <input
                id="offer-discount"
                name="discountPercent"
                type="number"
                min="1"
                max="99"
                step="0.5"
                value={form.discountPercent}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="offer-starts">Starts At</label>
              <input
                id="offer-starts"
                name="startsAt"
                type="datetime-local"
                value={form.startsAt}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="offer-ends">Ends At (optional unless limited-time)</label>
              <input
                id="offer-ends"
                name="endsAt"
                type="datetime-local"
                value={form.endsAt}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="offer-label">Offer Label (optional)</label>
              <input
                id="offer-label"
                name="label"
                type="text"
                maxLength={100}
                placeholder="e.g. Weekend Sale"
                value={form.label}
                onChange={handleChange}
              />
            </div>

            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="isLimitedTime"
                  checked={form.isLimitedTime}
                  onChange={handleChange}
                />
                <span>Show in Limited-Time Offers (with countdown)</span>
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingOfferId ? 'Update Offer' : 'Create Offer'}
            </button>
            {editingOfferId && (
              <button type="button" className="btn-outline" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="section-header">
          <h2>All Book Offers ({offers.length})</h2>
        </div>

        {offers.length === 0 ? (
          <p className="muted">No offers configured yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Discount</th>
                  <th>Price</th>
                  <th>Window</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => (
                  <tr key={offer.offerId}>
                    <td>
                      <div className="admin-book-cell">
                        <BookCover src={offer.coverImageUrl} title={offer.title} size="thumb" />
                        <div>
                          <div dir={getTextDir(offer.title)}>
                            <strong>{offer.title}</strong>
                          </div>
                          <code className="ltr-value">{offer.isbn}</code>
                          {offer.label && <div className="muted">{offer.label}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="ltr-value">
                      <strong>-{offer.discountPercent}%</strong>
                    </td>
                    <td className="ltr-value">
                      <span className="book-price-original">${offer.originalPrice.toFixed(2)}</span>{' '}
                      <strong>${offer.discountedPrice.toFixed(2)}</strong>
                    </td>
                    <td className="ltr-value">
                      <div>Start: {new Date(offer.startsAt).toLocaleString()}</div>
                      <div>End: {offer.endsAt ? new Date(offer.endsAt).toLocaleString() : 'No expiry'}</div>
                    </td>
                    <td>{offer.isLimitedTime ? 'Limited-Time' : "Today's Deal"}</td>
                    <td>
                      <span
                        className={`status-pill status-${offer.status.toLowerCase()}`}
                      >
                        {offer.status}
                      </span>
                    </td>
                    <td>
                      <div className="inline-controls">
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          onClick={() => startEdit(offer)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger-outline btn-sm"
                          onClick={() => handleDeleteOffer(offer.offerId)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-header">
          <div>
            <h2>Featured Books Management</h2>
            <p className="muted">
              Toggle which books are showcased in the homepage Featured Books shelf (
              {books.filter((b) => b.isFeatured).length} currently featured).
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Author(s)</th>
                <th>Category</th>
                <th>Price</th>
                <th>Featured</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.isbn}>
                  <td>
                    <div className="admin-book-cell">
                      <BookCover src={book.coverImageUrl} title={book.title} size="thumb" />
                      <div>
                        <div dir={getTextDir(book.title)}>
                          <strong>{book.title}</strong>
                        </div>
                        <code className="ltr-value">{book.isbn}</code>
                      </div>
                    </div>
                  </td>
                  <td dir={getTextDir(book.authors[0] || '')}>{book.authors.join(', ')}</td>
                  <td>
                    <span className="badge">{book.category}</span>
                  </td>
                  <td className="ltr-value">${book.sellingPrice.toFixed(2)}</td>
                  <td>
                    <button
                      type="button"
                      className={book.isFeatured ? 'btn-primary btn-sm' : 'btn-outline btn-sm'}
                      disabled={togglingIsbn === book.isbn}
                      onClick={() => handleToggleFeatured(book)}
                    >
                      {togglingIsbn === book.isbn
                        ? 'Saving...'
                        : book.isFeatured
                          ? 'Featured ✓'
                          : 'Add to Featured'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
