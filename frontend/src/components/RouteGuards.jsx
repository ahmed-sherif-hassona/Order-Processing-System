import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner message="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export function RequireGuest() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Checking session..." />;
  }

  if (user) {
    return <Navigate to={user.role === 'Admin' ? '/admin' : '/'} replace />;
  }

  return <Outlet />;
}

export function RequireRole({ allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner message="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <section className="card">
        <h1>Access Denied</h1>
        <p className="muted">You do not have permission to view this page.</p>
        <p className="meta">
          <Link to={user.role === 'Admin' ? '/admin' : '/'}>
            Return to {user.role === 'Admin' ? 'Admin Dashboard' : 'Books Catalog'}
          </Link>
        </p>
      </section>
    );
  }

  return <Outlet />;
}
