import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import LoadingSpinner from './LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { loading } = useAuth();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        {loading ? <LoadingSpinner message="Checking session..." /> : <Outlet />}
      </main>
      <footer className="footer">
        <div className="footer-inner">Online Bookstore &amp; Order Processing System</div>
      </footer>
    </div>
  );
}
