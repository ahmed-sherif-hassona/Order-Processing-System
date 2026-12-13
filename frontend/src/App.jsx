import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import { RequireGuest, RequireRole } from './components/RouteGuards';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PlaceholderPage from './pages/PlaceholderPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route
              path="/"
              element={
                <PlaceholderPage
                  title="Books Catalog"
                  description="Browse and search books by ISBN, title, category, author, or publisher."
                />
              }
            />
            <Route
              path="/books/:isbn"
              element={
                <PlaceholderPage
                  title="Book Details"
                  description="Book details, authors, publisher, price, and availability."
                />
              }
            />

            <Route element={<RequireGuest />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<RequireRole allowedRoles={['Customer']} />}>
              <Route
                path="/cart"
                element={
                  <PlaceholderPage
                    title="Shopping Cart"
                    description="Review cart items and proceed to checkout."
                  />
                }
              />
              <Route
                path="/orders"
                element={
                  <PlaceholderPage
                    title="Order History"
                    description="View your completed orders and historical item prices."
                  />
                }
              />
              <Route
                path="/profile"
                element={
                  <PlaceholderPage
                    title="Customer Profile"
                    description="Update your personal details and password."
                  />
                }
              />
            </Route>

            <Route element={<RequireRole allowedRoles={['Admin']} />}>
              <Route
                path="/admin"
                element={
                  <PlaceholderPage
                    title="Admin Dashboard"
                    description="Manage books, authors, publishers, replenishment orders, and reports."
                  />
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
