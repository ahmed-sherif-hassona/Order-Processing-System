import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    shippingAddress: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validateForm() {
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const username = form.username.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const shippingAddress = form.shippingAddress.trim();

    if (!firstName || !lastName || !username || !email || !phone || !shippingAddress || !form.password) {
      return 'All fields are required.';
    }
    if (username.length > 50) {
      return 'Username must be at most 50 characters.';
    }
    if (!EMAIL_REGEX.test(email) || email.length > 255) {
      return 'Please enter a valid email address.';
    }
    if (phone.length > 30) {
      return 'Phone number must be at most 30 characters.';
    }
    if (form.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        shippingAddress: form.shippingAddress.trim(),
        password: form.password,
      });
      navigate('/login', {
        replace: true,
        state: { registeredMessage: 'Account created successfully. Please sign in.' },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card auth-card">
      <h1>Create Account</h1>
      <p className="muted">Register as a new Customer to shop and place orders.</p>

      <ErrorMessage message={error} />

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="reg-firstName">First Name</label>
            <input
              id="reg-firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              value={form.firstName}
              onChange={handleChange}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-lastName">Last Name</label>
            <input
              id="reg-lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              value={form.lastName}
              onChange={handleChange}
              disabled={submitting}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="reg-username">Username</label>
          <input
            id="reg-username"
            name="username"
            type="text"
            autoComplete="username"
            value={form.username}
            onChange={handleChange}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-phone">Phone</label>
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={handleChange}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-shippingAddress">Shipping Address</label>
          <textarea
            id="reg-shippingAddress"
            name="shippingAddress"
            rows="2"
            autoComplete="street-address"
            value={form.shippingAddress}
            onChange={handleChange}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            disabled={submitting}
            required
          />
          <span className="field-hint">At least 6 characters.</span>
        </div>

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </section>
  );
}
