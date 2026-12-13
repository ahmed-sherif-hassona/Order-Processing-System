import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, loading, isAdmin, isCustomer, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
      navigate('/');
    } catch {
      navigate('/');
    }
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            &#9670;
          </span>
          <span className="brand-text">
            <span className="brand-en">Dar Al-Kitab</span>
            <span className="brand-ar" dir="rtl">
              دار الكتاب
            </span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end>
            Catalog
          </NavLink>

          {!loading && isCustomer && (
            <>
              <NavLink to="/cart">Cart</NavLink>
              <NavLink to="/orders">Orders</NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </>
          )}

          {!loading && isAdmin && <NavLink to="/admin">Admin Dashboard</NavLink>}

          {!loading && !user && (
            <>
              <NavLink to="/login">Sign In</NavLink>
              <NavLink to="/register" className="nav-cta">
                Create Account
              </NavLink>
            </>
          )}

          {!loading && user && (
            <div className="nav-user">
              <span className="nav-username" dir="ltr">
                {user.username}
                <span className="role-pill">{user.role}</span>
              </span>
              <button type="button" className="btn-nav-logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
