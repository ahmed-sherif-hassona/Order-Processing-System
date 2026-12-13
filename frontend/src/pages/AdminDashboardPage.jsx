import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function AdminDashboardPage() {
  const [books, setBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [publisherOrders, setPublisherOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      setLoading(true);
      setError('');
      try {
        const [booksData, ordersData] = await Promise.all([
          api.get('/books?page=1&limit=100'),
          api.get('/admin/publisher-orders'),
        ]);
        if (!cancelled) {
          setBooks(booksData.books || []);
          setTotalBooks(booksData.pagination?.total ?? (booksData.books?.length || 0));
          setPublisherOrders(ordersData.publisherOrders || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOverview();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading admin dashboard..." />;
  }

  const totalInventory = books.reduce((sum, b) => sum + Number(b.stockQuantity || 0), 0);
  const lowStockBooks = books.filter((b) => b.stockQuantity < b.minimumStock);
  const pendingOrders = publisherOrders.filter((o) => o.status === 'Pending');
  const recentOrders = publisherOrders.slice(0, 5);

  return (
    <div className="stack">
      <ErrorMessage message={error} />

      <div className="stats-grid">
        <div className="card stat-card">
          <span className="stat-label">Total Books</span>
          <strong className="stat-value">{totalBooks}</strong>
          <Link to="/admin/books" className="stat-link">
            Manage Books
          </Link>
        </div>

        <div className="card stat-card">
          <span className="stat-label">Total Inventory (Copies)</span>
          <strong className="stat-value">{totalInventory}</strong>
          <span className="muted">
            {lowStockBooks.length} {lowStockBooks.length === 1 ? 'book' : 'books'} below threshold
          </span>
        </div>

        <div className="card stat-card">
          <span className="stat-label">Pending Publisher Orders</span>
          <strong className="stat-value">{pendingOrders.length}</strong>
          <Link to="/admin/publisher-orders" className="stat-link">
            Review &amp; Confirm
          </Link>
        </div>
      </div>

      <section className="card">
        <div className="section-header">
          <div>
            <h2>Recent Publisher Orders</h2>
            <p className="muted">Latest replenishment orders across Pending and Confirmed statuses.</p>
          </div>
          <Link to="/admin/publisher-orders" className="btn-outline">
            View All Orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="muted meta">No publisher orders recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>ISBN</th>
                  <th>Book Title</th>
                  <th>Publisher</th>
                  <th>Qty</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.orderId}>
                    <td>#{order.orderId}</td>
                    <td>
                      <code>{order.isbn}</code>
                    </td>
                    <td>{order.bookTitle}</td>
                    <td>{order.publisherName}</td>
                    <td>{order.quantity}</td>
                    <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                    <td>
                      <span className={order.status === 'Pending' ? 'badge-warn' : 'badge'}>
                        {order.status}
                      </span>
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
