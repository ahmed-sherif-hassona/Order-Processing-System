import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function AdminPublisherOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadOrders = useCallback(async (status) => {
    setError('');
    try {
      const query = status ? `?status=${encodeURIComponent(status)}` : '';
      const data = await api.get(`/admin/publisher-orders${query}`);
      setOrders(data.publisherOrders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load publisher orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    loadOrders(statusFilter);
  }, [statusFilter, loadOrders]);

  async function handleConfirm(orderId) {
    setConfirmingId(orderId);
    setError('');
    setSuccess('');
    try {
      await api.put(`/admin/publisher-orders/${orderId}/confirm`);
      setSuccess(`Publisher order #${orderId} confirmed. Book stock was replenished automatically.`);
      await loadOrders(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm publisher order.');
    } finally {
      setConfirmingId(null);
    }
  }

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h1>Publisher Replenishment Orders</h1>
          <p className="muted">
            Confirm Pending orders to increase book inventory by the ordered quantity (10 copies).
          </p>
        </div>

        <div className="form-group filter-select">
          <label htmlFor="po-status-filter">Filter by Status</label>
          <select
            id="po-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
          </select>
        </div>
      </div>

      <ErrorMessage message={error} />
      {success && (
        <div className="success-box" role="status">
          {success}
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading publisher orders..." />
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <h2>No publisher orders found</h2>
          <p className="muted">No orders match the selected filter.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>ISBN</th>
                <th>Book Title</th>
                <th>Publisher</th>
                <th>Quantity</th>
                <th>Order Date</th>
                <th>Status</th>
                <th>Confirmed At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.orderId}>
                  <td>#{order.orderId}</td>
                  <td>
                    <code>{order.isbn}</code>
                  </td>
                  <td>{order.bookTitle}</td>
                  <td>{order.publisherName}</td>
                  <td>{order.quantity}</td>
                  <td>{new Date(order.orderDate).toLocaleString()}</td>
                  <td>
                    <span className={order.status === 'Pending' ? 'badge-warn' : 'badge'}>
                      {order.status}
                    </span>
                  </td>
                  <td>{order.confirmedAt ? new Date(order.confirmedAt).toLocaleString() : '—'}</td>
                  <td>
                    {order.status === 'Pending' ? (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={confirmingId === order.orderId}
                        onClick={() => handleConfirm(order.orderId)}
                      >
                        {confirmingId === order.orderId ? 'Confirming...' : 'Confirm'}
                      </button>
                    ) : (
                      <span className="muted">Confirmed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
