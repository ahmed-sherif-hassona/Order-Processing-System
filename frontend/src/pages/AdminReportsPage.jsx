import { useEffect, useState } from 'react';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

function formatDateInput(date) {
  return date.toISOString().slice(0, 10);
}

export default function AdminReportsPage() {
  const today = new Date();
  const oneYearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);

  // Report 1: Sales by date range
  const [startDate, setStartDate] = useState(formatDateInput(oneYearAgo));
  const [endDate, setEndDate] = useState(formatDateInput(today));
  const [salesReport, setSalesReport] = useState(null);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState('');

  // Report 2: Top 5 customers (rolling 3 months)
  const [topCustomers, setTopCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState('');

  // Report 3: Top 3 books in category
  const [category, setCategory] = useState('Science');
  const [topBooks, setTopBooks] = useState([]);
  const [topBooksLoading, setTopBooksLoading] = useState(true);
  const [topBooksError, setTopBooksError] = useState('');

  // Report 4: Publisher order count for ISBN
  const [isbnInput, setIsbnInput] = useState('');
  const [orderCountResult, setOrderCountResult] = useState(null);
  const [orderCountLoading, setOrderCountLoading] = useState(false);
  const [orderCountError, setOrderCountError] = useState('');

  // Report 5: Pending publisher orders
  const [pendingOrders, setPendingOrders] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingError, setPendingError] = useState('');

  async function fetchSales(start, end) {
    setSalesLoading(true);
    setSalesError('');
    try {
      const startIso = new Date(`${start}T00:00:00.000Z`).toISOString();
      const endIso = new Date(`${end}T23:59:59.999Z`).toISOString();
      const data = await api.get(
        `/admin/reports/sales?startDate=${encodeURIComponent(startIso)}&endDate=${encodeURIComponent(endIso)}`
      );
      setSalesReport(data);
    } catch (err) {
      setSalesReport(null);
      setSalesError(err instanceof Error ? err.message : 'Failed to load sales report.');
    } finally {
      setSalesLoading(false);
    }
  }

  async function fetchTopBooks(selectedCategory) {
    setTopBooksLoading(true);
    setTopBooksError('');
    try {
      const data = await api.get(
        `/admin/reports/top-books?category=${encodeURIComponent(selectedCategory)}`
      );
      setTopBooks(data.books || []);
    } catch (err) {
      setTopBooks([]);
      setTopBooksError(err instanceof Error ? err.message : 'Failed to load top books report.');
    } finally {
      setTopBooksLoading(false);
    }
  }

  useEffect(() => {
    fetchSales(startDate, endDate);

    api
      .get('/admin/reports/top-customers')
      .then((data) => setTopCustomers(data.customers || []))
      .catch((err) =>
        setCustomersError(err instanceof Error ? err.message : 'Failed to load top customers.')
      )
      .finally(() => setCustomersLoading(false));

    api
      .get('/admin/reports/pending-publisher-orders')
      .then((data) => setPendingOrders(data.pendingOrders || []))
      .catch((err) =>
        setPendingError(err instanceof Error ? err.message : 'Failed to load pending orders.')
      )
      .finally(() => setPendingLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchTopBooks(category);
  }, [category]);

  function handleSalesSubmit(event) {
    event.preventDefault();
    if (!startDate || !endDate) {
      setSalesError('Start date and end date are required.');
      return;
    }
    fetchSales(startDate, endDate);
  }

  async function handleOrderCountSubmit(event) {
    event.preventDefault();
    setOrderCountError('');
    setOrderCountResult(null);

    if (!isbnInput.trim()) {
      setOrderCountError('Please enter an ISBN.');
      return;
    }

    setOrderCountLoading(true);
    try {
      const data = await api.get(
        `/admin/reports/publisher-order-count/${encodeURIComponent(isbnInput.trim())}`
      );
      setOrderCountResult(data);
    } catch (err) {
      setOrderCountError(err instanceof Error ? err.message : 'Failed to fetch order count.');
    } finally {
      setOrderCountLoading(false);
    }
  }

  return (
    <div className="stack">
      {/* Report 1: Sales by Date Range */}
      <section className="card">
        <h2>1. Sales Summary by Date Range</h2>
        <form className="inline-form" onSubmit={handleSalesSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="rpt-start">Start Date</label>
            <input
              id="rpt-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="rpt-end">End Date</label>
            <input
              id="rpt-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={salesLoading}>
            {salesLoading ? 'Loading...' : 'Run Report'}
          </button>
        </form>

        <ErrorMessage message={salesError} />
        {salesReport && (
          <div className="stats-grid meta">
            <div className="stat-box">
              <span className="stat-label">Total Books Sold</span>
              <strong className="stat-value">{salesReport.totalBooksSold}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">Total Sales Amount</span>
              <strong className="stat-value">${salesReport.totalSalesAmount.toFixed(2)}</strong>
            </div>
          </div>
        )}
      </section>

      {/* Report 2: Top 5 Customers (Last 3 Months) */}
      <section className="card">
        <h2>2. Top 5 Customers (Last 3 Months)</h2>
        <ErrorMessage message={customersError} />
        {customersLoading ? (
          <LoadingSpinner message="Loading top customers..." />
        ) : topCustomers.length === 0 ? (
          <p className="muted">No customer orders found in the last 3 months.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Customer</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Orders</th>
                  <th>Total Purchase Amount</th>
                </tr>
              </thead>
              <tbody>
                {topCustomers.map((c, idx) => (
                  <tr key={c.userId}>
                    <td>#{idx + 1}</td>
                    <td>
                      {c.firstName} {c.lastName}
                    </td>
                    <td>{c.username}</td>
                    <td>{c.email}</td>
                    <td>{c.orderCount}</td>
                    <td>
                      <strong>${c.totalPurchaseAmount.toFixed(2)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Report 3: Top 3 Selling Books by Category */}
      <section className="card">
        <div className="section-header">
          <div>
            <h2>3. Top 3 Selling Books by Category</h2>
            <p className="muted">All-time sales ranked by total copies sold (ISBN tie-breaker).</p>
          </div>
          <div className="form-group filter-select">
            <label htmlFor="rpt-category">Category</label>
            <select
              id="rpt-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ErrorMessage message={topBooksError} />
        {topBooksLoading ? (
          <LoadingSpinner message="Loading top selling books..." />
        ) : topBooks.length === 0 ? (
          <p className="muted meta">No sales recorded in {category}.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>ISBN</th>
                  <th>Title</th>
                  <th>Copies Sold</th>
                  <th>Total Sales</th>
                </tr>
              </thead>
              <tbody>
                {topBooks.map((b, idx) => (
                  <tr key={b.isbn}>
                    <td>#{idx + 1}</td>
                    <td>
                      <code>{b.isbn}</code>
                    </td>
                    <td>{b.title}</td>
                    <td>
                      <strong>{b.totalCopiesSold}</strong>
                    </td>
                    <td>${b.totalSalesAmount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Report 4: Publisher Order Count for a Book */}
      <section className="card">
        <h2>4. Publisher Order Count by Book ISBN</h2>
        <p className="muted">Counts both Pending and Confirmed replenishment orders for a book.</p>

        <form className="inline-form" onSubmit={handleOrderCountSubmit} noValidate>
          <div className="form-group grow">
            <label htmlFor="rpt-isbn">Book ISBN</label>
            <input
              id="rpt-isbn"
              type="text"
              placeholder="e.g. 9780596517748"
              value={isbnInput}
              onChange={(e) => setIsbnInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={orderCountLoading}>
            {orderCountLoading ? 'Checking...' : 'Check Count'}
          </button>
        </form>

        <ErrorMessage message={orderCountError} />
        {orderCountResult && (
          <div className="success-box" role="status">
            ISBN <code>{orderCountResult.isbn}</code> has been ordered from its publisher{' '}
            <strong>{orderCountResult.orderCount}</strong>{' '}
            {orderCountResult.orderCount === 1 ? 'time' : 'times'}.
          </div>
        )}
      </section>

      {/* Report 5: Pending Publisher Orders */}
      <section className="card">
        <h2>5. Pending Publisher Orders</h2>
        <ErrorMessage message={pendingError} />
        {pendingLoading ? (
          <LoadingSpinner message="Loading pending publisher orders..." />
        ) : pendingOrders.length === 0 ? (
          <p className="muted">No pending publisher orders.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>ISBN</th>
                  <th>Quantity</th>
                  <th>Order Date</th>
                </tr>
              </thead>
              <tbody>
                {pendingOrders.map((po) => (
                  <tr key={po.orderId}>
                    <td>#{po.orderId}</td>
                    <td>
                      <code>{po.isbn}</code>
                    </td>
                    <td>{po.quantity}</td>
                    <td>{new Date(po.orderDate).toLocaleString()}</td>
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
