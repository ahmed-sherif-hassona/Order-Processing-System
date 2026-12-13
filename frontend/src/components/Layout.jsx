import { Link, Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import LoadingSpinner from './LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { loading, isAdmin, isCustomer } = useAuth();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        {loading ? <LoadingSpinner message="Checking session..." /> : <Outlet />}
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <strong>Dar Al-Kitab</strong>
            <span className="footer-ar" dir="rtl">
              دار الكتاب — مكتبة إلكترونية ونظام إدارة الطلبات
            </span>
          </div>
          <div className="footer-links">
            <Link to="/">Catalog</Link>
            {isCustomer && <Link to="/cart">Cart</Link>}
            {isCustomer && <Link to="/orders">Orders</Link>}
            {isCustomer && <Link to="/profile">Profile</Link>}
            {isAdmin && <Link to="/admin">Admin</Link>}
          </div>
          <div className="footer-copy">
            Online Bookstore &amp; Order Processing System &middot; PostgreSQL &middot; React
          </div>
        </div>
      </footer>
    </div>
  );
}
