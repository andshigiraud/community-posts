import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleReset(e) {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
      // Sign out and go to login after a short delay
      setTimeout(async () => {
        await supabase.auth.signOut();
        navigate('/login');
      }, 2500);
    }
  }

  // Wait for auth to resolve before deciding whether the link is valid
  if (loading) {
    return (
      <div className="container">
        <p className="status-text">Loading…</p>
      </div>
    );
  }

  // No session means the link is expired, already used, or missing
  if (!user) {
    return (
      <div className="container">
        <div className="create-form">
          <h2 style={{ color: '#111827' }}>Link expired or invalid</h2>
          <p style={{ color: '#374151', lineHeight: 1.7 }}>
            This password reset link has expired or already been used.
            Please request a new one.
          </p>
          <Link
            to="/forgot-password"
            className="btn btn-primary"
            style={{ textDecoration: 'none', textAlign: 'center' }}
          >
            Request a new link
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="container">
        <div className="create-form">
          <h2 style={{ color: '#111827' }}>Password updated!</h2>
          <p style={{ color: '#374151', lineHeight: 1.7 }}>
            Your password has been changed. Redirecting you to login…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Set new password</h1>

      <form onSubmit={handleReset} className="create-form">
        {error && <p className="error">{error}</p>}

        <label>
          New password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
            autoComplete="new-password"
          />
        </label>

        <label>
          Confirm new password
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="new-password"
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </div>
  );
}
