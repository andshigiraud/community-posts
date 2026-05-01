import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function Navbar() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">Community Posts</Link>

      <div className="navbar-actions">
        {!loading && (
          user ? (
            <>
              <span className="navbar-email">{user.email}</span>
              <button onClick={handleLogout} className="btn btn-sm">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-sm">Log in</Link>
              <Link to="/signup" className="btn btn-sm btn-primary">Sign up</Link>
            </>
          )
        )}
      </div>
    </nav>
  );
}
