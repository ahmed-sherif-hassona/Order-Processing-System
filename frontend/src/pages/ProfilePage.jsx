import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function ProfilePage() {
  const { refreshUser } = useAuth();

  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    shippingAddress: '',
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setLoadError('');
      try {
        const data = await api.get('/auth/me');
        if (!cancelled && data.user) {
          setProfile({
            firstName: data.user.firstName || '',
            lastName: data.user.lastName || '',
            username: data.user.username || '',
            email: data.user.email || '',
            phone: data.user.phone || '',
            shippingAddress: data.user.shippingAddress || '',
          });
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load profile.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleProfileChange(event) {
    const { name, value } = event.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (
      !profile.firstName.trim() ||
      !profile.lastName.trim() ||
      !profile.username.trim() ||
      !profile.email.trim() ||
      !profile.phone.trim() ||
      !profile.shippingAddress.trim()
    ) {
      setProfileError('All profile fields are required.');
      return;
    }

    setSavingProfile(true);
    try {
      const data = await api.put('/auth/profile', {
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        username: profile.username.trim(),
        email: profile.email.trim().toLowerCase(),
        phone: profile.phone.trim(),
        shippingAddress: profile.shippingAddress.trim(),
      });
      if (data.user) {
        setProfile({
          firstName: data.user.firstName || '',
          lastName: data.user.lastName || '',
          username: data.user.username || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          shippingAddress: data.user.shippingAddress || '',
        });
      }
      await refreshUser();
      setProfileSuccess('Profile updated successfully.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword) {
      setPasswordError('Current password and new password are required.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPasswordSuccess('Password updated successfully.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading your profile..." />;
  }

  if (loadError) {
    return (
      <section className="card">
        <h1>Customer Profile</h1>
        <ErrorMessage message={loadError} />
      </section>
    );
  }

  return (
    <div className="two-col-grid">
      <section className="card">
        <h1>Profile Details</h1>
        <p className="muted">Update your account and shipping details.</p>

        <ErrorMessage message={profileError} />
        {profileSuccess && (
          <div className="success-box" role="status">
            {profileSuccess}
          </div>
        )}

        <form className="form" onSubmit={handleProfileSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="prof-firstName">First Name</label>
              <input
                id="prof-firstName"
                name="firstName"
                type="text"
                value={profile.firstName}
                onChange={handleProfileChange}
                disabled={savingProfile}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-lastName">Last Name</label>
              <input
                id="prof-lastName"
                name="lastName"
                type="text"
                value={profile.lastName}
                onChange={handleProfileChange}
                disabled={savingProfile}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="prof-username">Username</label>
            <input
              id="prof-username"
              name="username"
              type="text"
              value={profile.username}
              onChange={handleProfileChange}
              disabled={savingProfile}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-email">Email</label>
            <input
              id="prof-email"
              name="email"
              type="email"
              value={profile.email}
              onChange={handleProfileChange}
              disabled={savingProfile}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-phone">Phone</label>
            <input
              id="prof-phone"
              name="phone"
              type="tel"
              value={profile.phone}
              onChange={handleProfileChange}
              disabled={savingProfile}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-address">Shipping Address</label>
            <textarea
              id="prof-address"
              name="shippingAddress"
              rows="2"
              value={profile.shippingAddress}
              onChange={handleProfileChange}
              disabled={savingProfile}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Change Password</h2>
        <p className="muted">Enter your current password to set a new one.</p>

        <ErrorMessage message={passwordError} />
        {passwordSuccess && (
          <div className="success-box" role="status">
            {passwordSuccess}
          </div>
        )}

        <form className="form" onSubmit={handlePasswordSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="prof-current-pw">Current Password</label>
            <input
              id="prof-current-pw"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={savingPassword}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-new-pw">New Password</label>
            <input
              id="prof-new-pw"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={savingPassword}
              required
            />
            <span className="field-hint">At least 6 characters.</span>
          </div>

          <button type="submit" className="btn-primary" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
