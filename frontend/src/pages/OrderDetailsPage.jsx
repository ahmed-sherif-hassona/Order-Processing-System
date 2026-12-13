import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import BookCover from '../components/BookCover';
import { getTextDir } from '../utils/bidi';

export default function OrderDetailsPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get(`/orders/${encodeURIComponent(orderId || '')}`);
        if (!cancelled) {
          setOrder(data.order);
        }
      } catch (err) {
        if (!cancelled) {
          setOrder(null);
          setError(err instanceof Error ? err.message : 'Failed to load order details.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrder();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return <LoadingSpinner message="Loading order details..." />;
  }

  if (error || !order) {
    return (
      <section className="card">
        <h1>Order Not Found</h1>
        <ErrorMessage message={error || 'Unable to access this order.'} />
        <Link to="/orders" className="btn-outline">
          Back to Order History
        </Link>
      </section>
    );
  }

  return (
    <div className="stack">
      <div>
        <Link to="/orders" className="back-link">
          &larr; Back to Order History
        </Link>
      </div>

      <section className="card">
        <div className="section-header">
          <div>
            <h1>Order #{order.orderId}</h1>
            <p className="muted">Placed on {new Date(order.orderDate).toLocaleString()}</p>
          </div>
          <span className="badge">{order.paymentStatus}</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>ISBN</th>
                <th>Quantity</th>
                <th>Historical Unit Price</th>
                <th>Line Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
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
                  <td>{item.quantity}</td>
                  <td>${item.unitPrice.toFixed(2)}</td>
                  <td>${item.lineTotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="summary-total summary-total-right">
          <span>Order Total:</span>
          <strong>${order.totalPrice.toFixed(2)}</strong>
        </div>
      </section>
    </div>
  );
}
