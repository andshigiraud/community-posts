import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Redirect away if already logged in
  useEffect(() => {
    if (!loading && user) navigate('/');
  }, [user, loading, navigate]);

  async function handleSignup(e) {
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
    const { error } = await supabase.auth.signUp({ email, password });
    setSubmitting(false);

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
  }

  async function handleOAuth(provider) {
    setError('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  }

  if (loading) return null;

  // After successful signup, Supabase sends a confirmation email.
  // Show a "check your inbox" screen instead of auto-logging in.
  if (success) {
    return (
      <div className="container">
        <div className="create-form">
          <h2 style={{ color: '#111827' }}>Check your email</h2>
          <p style={{ color: '#374151', lineHeight: 1.7 }}>
            We sent a confirmation link to <strong>{email}</strong>.
            Click it to activate your account, then come back here to log in.
          </p>
          <Link
            to="/login"
            className="btn btn-primary"
            style={{ textDecoration: 'none', textAlign: 'center' }}
          >
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Create account</h1>

      <form onSubmit={handleSignup} className="create-form">
        {error && <p className="error">{error}</p>}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
          />
        </label>

        <label>
          Password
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
          Confirm password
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
            {submitting ? 'Creating account…' : 'Sign up'}
          </button>
        </div>

        <div className="auth-divider"><span>or continue with</span></div>

        <button
          type="button"
          className="btn btn-oauth"
          onClick={() => handleOAuth('google')}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

        <button
          type="button"
          className="btn btn-oauth"
          onClick={() => handleOAuth('apple')}
        >
          <svg width="16" height="19" viewBox="0 0 814 1000" aria-hidden="true" fill="currentColor">
            <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 382.8-.3 284.5 0 189.7 0 85.6 50.5 36 98.1 12.3 138.2-7.2 190.5-1 225.5-1c76 0 137.7 47.9 184.3 47.9 44.9 0 116.1-51.5 203.7-51.5 37.4.2 127 10.3 188.1 81.3zm-166.3-87.1c-12.3-57.4-20.5-117.1 28.7-161.8 44.5-40.9 112.5-62.7 168.8-65.1.8 81.4-22.4 144.1-64.7 192.7-41.1 46.9-103.5 77.3-132.8 34.2z"/>
          </svg>
          Continue with Apple
        </button>

        <p className="auth-links">
          Already have an account?{' '}
          <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
