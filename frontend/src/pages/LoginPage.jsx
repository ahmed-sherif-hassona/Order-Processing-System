import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';

function resolvePostLoginPath(user, fromPath) {
  if (fromPath && fromPath !== '/login' && fromPath !== '/register') {
    if (user.role === 'Admin' && fromPath.startsWith('/admin')) {
      return fromPath;
    }
    if (user.role === 'Customer' && !fromPath.startsWith('/admin')) {
      return fromPath;
    }
  }
  return user.role === 'Admin' ? '/admin' : '/';
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const registeredMessage = location.state?.registeredMessage || '';
  const fromPath = location.state?.from?.pathname || '';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setError('Username and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ username: trimmedUsername, password });
      const destination = resolvePostLoginPath(user, fromPath);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card auth-card">
      <h1>Login</h1>
      <p className="muted">Sign in with your Customer or Admin account.</p>

      {registeredMessage && (
        <div className="success-box" role="status">
          {registeredMessage}
        </div>
      )}

      <ErrorMessage message={error} />

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="login-username">Username</label>
          <input
            id="login-username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="auth-footer">
        Don&apos;t have an account? <Link to="/register">Register</Link>
      </p>
    </section>
  );
}
