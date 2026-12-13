import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get('/orders');
        if (!cancelled) {
          setOrders(data.orders || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load order history.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading your orders..." />;
  }

  return (
    <section className="card">
      <h1>Order History</h1>
      <p className="muted">View your completed orders and historical purchase totals.</p>

      <ErrorMessage message={error} />

      {orders.length === 0 && !error ? (
        <div className="empty-state">
          <h2>No orders yet</h2>
          <p className="muted">Completed purchases will appear here.</p>
          <p className="meta">
            <Link to="/" className="btn-primary">
              Browse Books
            </Link>
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Order Date</th>
                <th>Items</th>
                <th>Status</th>
                <th>Total Price</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <tr key={order.orderId}>
                    <td>#{order.orderId}</td>
                    <td>{new Date(order.orderDate).toLocaleString()}</td>
                    <td>
                      {totalQty} {totalQty === 1 ? 'book' : 'books'}
                    </td>
                    <td>
                      <span className="badge">{order.paymentStatus}</span>
                    </td>
                    <td>
                      <strong>${order.totalPrice.toFixed(2)}</strong>
                    </td>
                    <td>
                      <Link to={`/orders/${order.orderId}`} className="btn-outline">
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
