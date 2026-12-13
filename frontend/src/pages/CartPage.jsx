import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import BookCover from '../components/BookCover';
import { getTextDir } from '../utils/bidi';

export default function CartPage() {
  const [items, setItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadCart = useCallback(async () => {
    setError('');
    try {
      const data = await api.get('/cart');
      const nextItems = data.items || [];
      setItems(nextItems);
      setCartTotal(Number(data.cartTotal || 0));
      const nextQty = {};
      for (const item of nextItems) {
        nextQty[item.isbn] = String(item.quantity);
      }
      setQuantities(nextQty);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cart.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function handleUpdateQuantity(isbn) {
    const qty = Number(quantities[isbn]);
    if (!Number.isInteger(qty) || qty < 1) {
      setError('Quantity must be a positive whole number.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await api.put(`/cart/items/${encodeURIComponent(isbn)}`, { quantity: qty });
      await loadCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update quantity.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveItem(isbn) {
    setBusy(true);
    setError('');
    try {
      await api.delete(`/cart/items/${encodeURIComponent(isbn)}`);
      await loadCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove item.');
    } finally {
      setBusy(false);
    }
  }

  async function handleClearCart() {
    setBusy(true);
    setError('');
    try {
      await api.delete('/cart');
      await loadCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear cart.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading your shopping cart..." />;
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="section-header">
          <div>
            <h1>Shopping Cart</h1>
            <p className="muted">Review your selected books before checking out.</p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              className="btn-outline"
              disabled={busy}
              onClick={handleClearCart}
            >
              Clear Cart
            </button>
          )}
        </div>

        <ErrorMessage message={error} />

        {items.length === 0 ? (
          <div className="empty-state">
            <h2>Your cart is empty</h2>
            <p className="muted">Browse the catalog to add books to your cart.</p>
            <p className="meta">
              <Link to="/" className="btn-primary">
                Browse Books
              </Link>
            </p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>ISBN</th>
                    <th>Unit Price</th>
                    <th>Quantity</th>
                    <th>Line Total</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.isbn}>
                      <td>
                        <div className="admin-book-cell">
                          <BookCover src={item.coverImageUrl} title={item.title} size="thumb" />
                          <Link to={`/books/${item.isbn}`} dir={getTextDir(item.title)}>
                            {item.title}
                          </Link>
                        </div>
                      </td>
                      <td>
                        <code>{item.isbn}</code>
                      </td>
                      <td>${item.unitPrice.toFixed(2)}</td>
                      <td>
                        <div className="inline-controls">
                          <input
                            type="number"
                            min="1"
                            aria-label={`Quantity for ${item.title}`}
                            className="qty-input"
                            value={quantities[item.isbn] ?? String(item.quantity)}
                            onChange={(e) =>
                              setQuantities((prev) => ({ ...prev, [item.isbn]: e.target.value }))
                            }
                            disabled={busy}
                          />
                          <button
                            type="button"
                            className="btn-outline"
                            disabled={busy}
                            onClick={() => handleUpdateQuantity(item.isbn)}
                          >
                            Update
                          </button>
                        </div>
                      </td>
                      <td>${item.lineTotal.toFixed(2)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-danger-outline"
                          disabled={busy}
                          onClick={() => handleRemoveItem(item.isbn)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cart-summary-bar">
              <div className="summary-total">
                <span>Cart Total:</span>
                <strong>${cartTotal.toFixed(2)}</strong>
              </div>
              <Link to="/checkout" className="btn-primary">
                Proceed to Checkout
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
