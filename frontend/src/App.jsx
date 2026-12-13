import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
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
              path="/login"
              element={
                <PlaceholderPage
                  title="Login"
                  description="Sign in to your Customer or Admin account."
                />
              }
            />
            <Route
              path="/register"
              element={
                <PlaceholderPage
                  title="Register"
                  description="Create a new Customer account."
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
            <Route
              path="/admin"
              element={
                <PlaceholderPage
                  title="Admin Dashboard"
                  description="Manage books, authors, publishers, replenishment orders, and reports."
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
