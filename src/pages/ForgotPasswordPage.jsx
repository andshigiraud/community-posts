import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // After clicking the email link, Supabase redirects here.
      // Make sure this URL is in your Supabase redirect allow-list.
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setSubmitting(false);

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
  }

  if (success) {
    return (
      <div className="container">
        <div className="create-form">
          <h2 style={{ color: '#111827' }}>Check your email</h2>
          <p style={{ color: '#374151', lineHeight: 1.7 }}>
            We sent a password reset link to <strong>{email}</strong>.
            Click the link in your inbox to set a new password.
          </p>
          <Link
            to="/login"
            className="btn"
            style={{ textDecoration: 'none', textAlign: 'center' }}
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Forgot password</h1>

      <form onSubmit={handleSubmit} className="create-form">
        {error && <p className="error">{error}</p>}

        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </button>
          <Link
            to="/login"
            className="btn"
            style={{ textDecoration: 'none', textAlign: 'center' }}
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
