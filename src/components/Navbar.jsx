import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { supabase } from '../lib/supabase';

const THEMES = [
  { value: 'dark',   label: 'Dark' },
  { value: 'light',  label: 'Light' },
  { value: 'purple', label: 'Purple' },
];

export default function Navbar() {
  const { user, loading } = useAuth();
  const { theme, setTheme, feedView, setFeedView } = usePreferences();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const wrapRef = useRef(null);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate('/');
  }

  useEffect(() => {
    function onOutsideClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    }
    if (settingsOpen) document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [settingsOpen]);

  return (
    <div ref={wrapRef} style={{ position: 'relative', zIndex: 200 }}>
      <nav className="navbar">
        <Link to="/" className="navbar-brand">Community Posts</Link>

        <div className="navbar-actions">
          <button
            className="btn btn-sm navbar-settings-btn"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-label="Open settings"
            aria-expanded={settingsOpen}
          >
            ⚙
          </button>

          {!loading && (
            user ? (
              <>
                <span className="navbar-email">{user.email}</span>
                <button onClick={handleLogout} className="btn btn-sm">Log out</button>
              </>
            ) : (
              <>
                <Link to="/login"  className="btn btn-sm">Log in</Link>
                <Link to="/signup" className="btn btn-sm btn-primary">Sign up</Link>
              </>
            )
          )}
        </div>
      </nav>

      {settingsOpen && (
        <div className="settings-panel">
          <div className="settings-section">
            <p className="settings-label">Theme</p>
            <div className="settings-btn-group">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  className={`btn btn-sm settings-opt-btn${theme === t.value ? ' settings-opt-active' : ''}`}
                  onClick={() => setTheme(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-section">
            <p className="settings-label">Feed view</p>
            <div className="settings-btn-group">
              <button
                className={`btn btn-sm settings-opt-btn${feedView === 'full' ? ' settings-opt-active' : ''}`}
                onClick={() => setFeedView('full')}
              >
                Full
              </button>
              <button
                className={`btn btn-sm settings-opt-btn${feedView === 'compact' ? ' settings-opt-active' : ''}`}
                onClick={() => setFeedView('compact')}
              >
                Compact
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
