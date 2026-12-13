import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getTextDir } from '../utils/bidi';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function ProfilePage() {
  const { refreshUser } = useAuth();

  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    shippingAddress: '',
    createdAt: null,
  });

  const [dashboard, setDashboard] = useState({
    stats: { totalOrders: 0, totalBooksPurchased: 0, totalAmountSpent: 0 },
    purchasedBooks: [],
    recentOrders: [],
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [savingAddress, setSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [addressSuccess, setAddressSuccess] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setLoadError('');
      try {
        const [meData, dashData] = await Promise.all([
          api.get('/auth/me'),
          api.get('/orders/dashboard'),
        ]);
        if (!cancelled) {
          if (meData.user) {
            setProfile({
              firstName: meData.user.firstName || '',
              lastName: meData.user.lastName || '',
              username: meData.user.username || '',
              email: meData.user.email || '',
              phone: meData.user.phone || '',
              shippingAddress: meData.user.shippingAddress || '',
              createdAt: meData.user.createdAt || null,
            });
          }
          setDashboard({
            stats: dashData.stats || { totalOrders: 0, totalBooksPurchased: 0, totalAmountSpent: 0 },
            purchasedBooks: dashData.purchasedBooks || [],
            recentOrders: dashData.recentOrders || [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load customer dashboard.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleProfileChange(event) {
    const { name, value } = event.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  }

  async function persistProfile(target) {
    const isAddress = target === 'address';
    if (isAddress) {
      setAddressError('');
      setAddressSuccess('');
    } else {
      setProfileError('');
      setProfileSuccess('');
    }

    if (
      !profile.firstName.trim() ||
      !profile.lastName.trim() ||
      !profile.username.trim() ||
      !profile.email.trim() ||
      !profile.phone.trim() ||
      !profile.shippingAddress.trim()
    ) {
      const msg = isAddress
        ? 'Shipping address cannot be empty.'
        : 'All personal information fields are required.';
      if (isAddress) setAddressError(msg);
      else setProfileError(msg);
      return;
    }

    if (isAddress) setSavingAddress(true);
    else setSavingProfile(true);

    try {
      const data = await api.put('/auth/profile', {
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        username: profile.username.trim(),
        email: profile.email.trim().toLowerCase(),
        phone: profile.phone.trim(),
        shippingAddress: profile.shippingAddress.trim(),
      });
      if (data.user) {
        setProfile((prev) => ({
          ...prev,
          firstName: data.user.firstName || '',
          lastName: data.user.lastName || '',
          username: data.user.username || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          shippingAddress: data.user.shippingAddress || '',
          createdAt: data.user.createdAt || prev.createdAt,
        }));
      }
      await refreshUser();
      if (isAddress) setAddressSuccess('Shipping address updated successfully.');
      else setProfileSuccess('Personal information updated successfully.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile.';
      if (isAddress) setAddressError(msg);
      else setProfileError(msg);
    } finally {
      if (isAddress) setSavingAddress(false);
      else setSavingProfile(false);
    }
  }

  async function handlePersonalSubmit(event) {
    event.preventDefault();
    await persistProfile('personal');
  }

  async function handleAddressSubmit(event) {
    event.preventDefault();
    await persistProfile('address');
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword) {
      setPasswordError('Current password and new password are required.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPasswordSuccess('Password updated successfully.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading your dashboard..." />;
  }

  if (loadError) {
    return (
      <section className="card">
        <h1>Customer Dashboard</h1>
        <ErrorMessage message={loadError} />
      </section>
    );
  }

  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || profile.username;
  const memberSince = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div className="stack-lg">
      {/* 1. Profile Overview Banner & Real Statistics */}
      <section className="customer-hero">
        <div className="customer-hero-top">
          <div>
            <span className="hero-kicker">Customer Dashboard</span>
            <h1 className="customer-hero-name" dir={getTextDir(fullName)}>
              Welcome back, {fullName}
            </h1>
            <div className="customer-meta-row ltr-value">
              <span>@{profile.username}</span>
              <span>&middot;</span>
              <span>{profile.email}</span>
              {memberSince && (
                <>
                  <span>&middot;</span>
                  <span>Member since {memberSince}</span>
                </>
              )}
            </div>
          </div>

          <div className="customer-hero-actions">
            <Link to="/" className="btn-gold">
              Continue Exploring
            </Link>
            <Link to="/orders" className="btn-hero-outline">
              Full Order History
            </Link>
          </div>
        </div>

        <div className="customer-stats-grid">
          <div className="customer-stat-card">
            <span className="customer-stat-label">Total Orders</span>
            <strong className="customer-stat-value ltr-value">
              {dashboard.stats.totalOrders}
            </strong>
          </div>
          <div className="customer-stat-card">
            <span className="customer-stat-label">Books Purchased</span>
            <strong className="customer-stat-value ltr-value">
              {dashboard.stats.totalBooksPurchased}
            </strong>
          </div>
          <div className="customer-stat-card">
            <span className="customer-stat-label">Total Spent</span>
            <strong className="customer-stat-value ltr-value">
              ${dashboard.stats.totalAmountSpent.toFixed(2)}
            </strong>
          </div>
        </div>
      </section>

      {/* 2. My Purchased Books */}
      <section className="card">
        <div className="section-header">
          <div>
            <span className="section-kicker">Your Library</span>
            <h2 className="section-heading">My Purchased Books</h2>
          </div>
          {dashboard.purchasedBooks.length > 0 && (
            <span className="result-count">
              {dashboard.stats.totalBooksPurchased}{' '}
              {dashboard.stats.totalBooksPurchased === 1 ? 'copy' : 'copies'}
            </span>
          )}
        </div>

        {dashboard.purchasedBooks.length === 0 ? (
          <div className="empty-state">
            <h3>You haven&apos;t purchased any books yet</h3>
            <p className="muted">
              Once you complete an order, every book you purchase will appear here for quick access.
            </p>
            <p className="meta">
              <Link to="/" className="btn-primary">
                Browse Books Catalog
              </Link>
            </p>
          </div>
        ) : (
          <div className="purchased-books-grid">
            {dashboard.purchasedBooks.map((item) => {
              const authorText = item.authors.length > 0 ? item.authors.join(', ') : 'Unknown';
              return (
                <article
                  key={`${item.orderId}-${item.isbn}`}
                  className="purchased-book-card"
                >
                  <Link to={`/books/${item.isbn}`} className="purchased-book-cover">
                    <BookCover
                      src={item.coverImageUrl}
                      title={item.title}
                      author={authorText}
                      category={item.category}
                      size="card"
                    />
                  </Link>

                  <div className="purchased-book-body">
                    <div className="book-card-top">
                      <span className="badge">{item.category}</span>
                      <span className="status-pill status-active">{item.orderStatus}</span>
                    </div>

                    <h3 className="book-title" dir={getTextDir(item.title)}>
                      <Link to={`/books/${item.isbn}`}>{item.title}</Link>
                    </h3>

                    <p className="book-author" dir={getTextDir(authorText)}>
                      {authorText}
                    </p>

                    <div className="purchased-book-meta">
                      <span>
                        Purchased {new Date(item.purchaseDate).toLocaleDateString()}
                      </span>
                      <span className="ltr-value">
                        Qty: <strong>{item.quantity}</strong> &middot;{' '}
                        <Link to={`/orders/${item.orderId}`} className="text-link">
                          Order #{item.orderId}
                        </Link>
                      </span>
                    </div>

                    <div className="book-card-footer">
                      <span className="book-meta ltr-value">
                        ${item.unitPrice.toFixed(2)} each
                      </span>
                      <Link to={`/books/${item.isbn}`} className="text-link">
                        Book Details &rarr;
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Recent Orders */}
      <section className="card">
        <div className="section-header">
          <div>
            <span className="section-kicker">Order Activity</span>
            <h2 className="section-heading">Recent Orders</h2>
          </div>
          <Link to="/orders" className="btn-outline">
            View Full Order History &rarr;
          </Link>
        </div>

        {dashboard.recentOrders.length === 0 ? (
          <div className="empty-state">
            <p className="muted">No orders placed yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total Price</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentOrders.map((order) => (
                  <tr key={order.orderId}>
                    <td className="ltr-value">
                      <strong>#{order.orderId}</strong>
                    </td>
                    <td className="ltr-value">
                      {new Date(order.orderDate).toLocaleDateString()}
                    </td>
                    <td className="ltr-value">
                      {order.itemCount} {order.itemCount === 1 ? 'book' : 'books'}
                    </td>
                    <td className="ltr-value">
                      <strong>${order.totalPrice.toFixed(2)}</strong>
                    </td>
                    <td>
                      <span className="status-pill status-active">{order.paymentStatus}</span>
                    </td>
                    <td>
                      <Link to={`/orders/${order.orderId}`} className="text-link">
                        View Order &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Account Information (Personal Information, Shipping Address, Security) */}
      <section className="stack">
        <div>
          <span className="section-kicker">Account Settings</span>
          <h2 className="section-heading">Account Information</h2>
        </div>

        <div className="two-col-grid">
          {/* Personal Information */}
          <section className="card">
            <h3>Personal Information</h3>
            <p className="muted">Update your name, username, email, and phone number.</p>

            <ErrorMessage message={profileError} />
            {profileSuccess && (
              <div className="success-box" role="status">
                {profileSuccess}
              </div>
            )}

            <form className="form" onSubmit={handlePersonalSubmit} noValidate>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="prof-firstName">First Name</label>
                  <input
                    id="prof-firstName"
                    name="firstName"
                    type="text"
                    value={profile.firstName}
                    onChange={handleProfileChange}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prof-lastName">Last Name</label>
                  <input
                    id="prof-lastName"
                    name="lastName"
                    type="text"
                    value={profile.lastName}
                    onChange={handleProfileChange}
                    disabled={savingProfile}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="prof-username">Username</label>
                <input
                  id="prof-username"
                  name="username"
                  type="text"
                  dir="ltr"
                  value={profile.username}
                  onChange={handleProfileChange}
                  disabled={savingProfile}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-email">Email</label>
                <input
                  id="prof-email"
                  name="email"
                  type="email"
                  dir="ltr"
                  value={profile.email}
                  onChange={handleProfileChange}
                  disabled={savingProfile}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-phone">Phone</label>
                <input
                  id="prof-phone"
                  name="phone"
                  type="tel"
                  dir="ltr"
                  value={profile.phone}
                  onChange={handleProfileChange}
                  disabled={savingProfile}
                  required
                />
              </div>

              <button type="submit" className="btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Personal Info'}
              </button>
            </form>
          </section>

          <div className="stack">
            {/* Shipping Address */}
            <section className="card">
              <h3>Shipping Address</h3>
              <p className="muted">Manage the delivery address used for your book orders.</p>

              <ErrorMessage message={addressError} />
              {addressSuccess && (
                <div className="success-box" role="status">
                  {addressSuccess}
                </div>
              )}

              <form className="form" onSubmit={handleAddressSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="prof-address">Delivery Address</label>
                  <textarea
                    id="prof-address"
                    name="shippingAddress"
                    className="book-textarea"
                    rows={3}
                    dir="auto"
                    value={profile.shippingAddress}
                    onChange={handleProfileChange}
                    disabled={savingAddress}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" disabled={savingAddress}>
                  {savingAddress ? 'Saving...' : 'Save Shipping Address'}
                </button>
              </form>
            </section>

            {/* Security (Change Password) */}
            <section className="card">
              <h3>Security</h3>
              <p className="muted">Enter your current password to set a new one.</p>

              <ErrorMessage message={passwordError} />
              {passwordSuccess && (
                <div className="success-box" role="status">
                  {passwordSuccess}
                </div>
              )}

              <form className="form" onSubmit={handlePasswordSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="prof-current-pw">Current Password</label>
                  <input
                    id="prof-current-pw"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={savingPassword}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prof-new-pw">New Password</label>
                  <input
                    id="prof-new-pw"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={savingPassword}
                    required
                  />
                  <span className="field-hint">At least 6 characters.</span>
                </div>

                <button type="submit" className="btn-primary" disabled={savingPassword}>
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </section>
          </div>
        </div>
      </section>

      {/* 5. Continue Exploring */}
      <section className="card continue-exploring-band">
        <div>
          <h3>Continue Exploring</h3>
          <p className="muted">
            Discover new arrivals, best sellers, and active deals across our full catalog.
          </p>
        </div>
        <div className="inline-controls">
          <Link to="/" className="btn-primary">
            Browse Catalog
          </Link>
          <Link to="/cart" className="btn-outline">
            View Shopping Cart
          </Link>
        </div>
      </section>
    </div>
  );
}
