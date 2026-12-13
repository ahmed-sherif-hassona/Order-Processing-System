import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import { RequireGuest, RequireRole } from './components/RouteGuards';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BooksCatalogPage from './pages/BooksCatalogPage';
import BookDetailsPage from './pages/BookDetailsPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailsPage from './pages/OrderDetailsPage';
import ProfilePage from './pages/ProfilePage';
import AdminLayout from './components/AdminLayout';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminBooksPage from './pages/AdminBooksPage';
import AdminOffersPage from './pages/AdminOffersPage';
import AdminAuthorsPage from './pages/AdminAuthorsPage';
import AdminPublishersPage from './pages/AdminPublishersPage';
import AdminPublisherOrdersPage from './pages/AdminPublisherOrdersPage';
import AdminReportsPage from './pages/AdminReportsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<BooksCatalogPage />} />
            <Route path="/books/:isbn" element={<BookDetailsPage />} />

            <Route element={<RequireGuest />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<RequireRole allowedRoles={['Customer']} />}>
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route element={<RequireRole allowedRoles={['Admin']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="books" element={<AdminBooksPage />} />
                <Route path="offers" element={<AdminOffersPage />} />
                <Route path="authors" element={<AdminAuthorsPage />} />
                <Route path="publishers" element={<AdminPublishersPage />} />
                <Route path="publisher-orders" element={<AdminPublisherOrdersPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
