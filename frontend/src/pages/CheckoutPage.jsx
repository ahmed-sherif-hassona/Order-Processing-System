import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function CheckoutPage() {
  const [items, setItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Use refs so mock card inputs are never held in persistent React state
  const cardNumberRef = useRef(null);
  const expiryDateRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get('/cart');
        if (!cancelled) {
          setItems(data.items || []);
          setCartTotal(Number(data.cartTotal || 0));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load cart for checkout.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCart();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCheckout(event) {
    event.preventDefault();
    if (submitting) return;

    setError('');
    const cardNumber = cardNumberRef.current?.value?.trim() || '';
    const expiryDate = expiryDateRef.current?.value?.trim() || '';

    if (!cardNumber || !expiryDate) {
      setError('Credit card number and expiry date (MM/YY) are required.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.post('/orders/checkout', { cardNumber, expiryDate });
      if (cardNumberRef.current) cardNumberRef.current.value = '';
      if (expiryDateRef.current) expiryDateRef.current.value = '';
      setConfirmedOrder(data.order);
      setItems([]);
      setCartTotal(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Preparing checkout..." />;
  }

  if (confirmedOrder) {
    return (
      <section className="card">
        <h1>Order Confirmed</h1>
        <div className="success-box" role="status">
          Thank you! Order <strong>#{confirmedOrder.orderId}</strong> has been placed successfully.
        </div>

        <dl className="details-list">
          <div>
            <dt>Order Number</dt>
            <dd>#{confirmedOrder.orderId}</dd>
          </div>
          <div>
            <dt>Order Date</dt>
            <dd>{new Date(confirmedOrder.orderDate).toLocaleString()}</dd>
          </div>
          <div>
            <dt>Payment Status</dt>
            <dd>{confirmedOrder.paymentStatus}</dd>
          </div>
          <div>
            <dt>Total Paid</dt>
            <dd>
              <strong>${confirmedOrder.totalPrice.toFixed(2)}</strong>
            </dd>
          </div>
        </dl>

        <div className="action-row">
          <Link to={`/orders/${confirmedOrder.orderId}`} className="btn-primary">
            View Order Details
          </Link>
          <Link to="/orders" className="btn-outline">
            All Orders
          </Link>
          <Link to="/" className="btn-outline">
            Continue Shopping
          </Link>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="card empty-state">
        <h1>Checkout</h1>
        <p className="muted">Your shopping cart is empty. Add books before checking out.</p>
        <p className="meta">
          <Link to="/" className="btn-primary">
            Browse Books
          </Link>
        </p>
      </section>
    );
  }

  return (
    <div className="stack">
      <div>
        <Link to="/cart" className="back-link">
          &larr; Back to Shopping Cart
        </Link>
      </div>

      <div className="two-col-grid">
        <section className="card">
          <h1>Order Summary</h1>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Qty</th>
                  <th>Unit Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.isbn}>
                    <td>{item.title}</td>
                    <td>{item.quantity}</td>
                    <td>${item.unitPrice.toFixed(2)}</td>
                    <td>${item.lineTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="summary-total summary-total-right">
            <span>Total:</span>
            <strong>${cartTotal.toFixed(2)}</strong>
          </div>
        </section>

        <section className="card">
          <h2>Mock Payment Details</h2>
          <p className="muted">
            Academic test checkout only. Card details are validated on the server and never stored.
          </p>

          <ErrorMessage message={error} />

          <form className="form" onSubmit={handleCheckout} noValidate>
            <div className="form-group">
              <label htmlFor="checkout-card">Credit Card Number</label>
              <input
                id="checkout-card"
                ref={cardNumberRef}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="13-19 digits (Luhn valid)"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="checkout-expiry">Expiry Date (MM/YY)</label>
              <input
                id="checkout-expiry"
                ref={expiryDateRef}
                type="text"
                autoComplete="off"
                placeholder="MM/YY"
                maxLength={5}
                disabled={submitting}
                required
              />
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Processing Order...' : `Pay $${cartTotal.toFixed(2)} & Place Order`}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
