import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="stack">
      <nav className="admin-subnav" aria-label="Admin sections">
        <NavLink to="/admin" end>
          Overview
        </NavLink>
        <NavLink to="/admin/books">Books</NavLink>
        <NavLink to="/admin/offers">Offers &amp; Featured</NavLink>
        <NavLink to="/admin/authors">Authors</NavLink>
        <NavLink to="/admin/publishers">Publishers</NavLink>
        <NavLink to="/admin/publisher-orders">Publisher Orders</NavLink>
        <NavLink to="/admin/reports">Reports</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
