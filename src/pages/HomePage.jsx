import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

function formatDate(dateString) {
  return new Date(dateString).toLocaleString();
}

export default function HomePage() {
  const { user, showWelcome, clearWelcome } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');

  useEffect(() => {
    fetchPosts();
  }, [sortBy]);

  async function fetchPosts() {
    setLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order(sortBy, { ascending: false });

    if (!error && data) {
      setPosts(data);
    }
    setLoading(false);
  }

  const filtered = posts.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container">
      {showWelcome && (
        <div className="welcome-banner">
          <div className="welcome-content">
            <h2>Welcome to Community Posts! 👋</h2>
            <p>You're logged in as <strong>{user?.email}</strong></p>
            <p>Share your ideas, engage with the community, and explore great content.</p>
          </div>
          <button onClick={clearWelcome} className="welcome-close">×</button>
        </div>
      )}

      <header className="page-header">
        <h1>Community Posts</h1>
        {user ? (
          <Link to="/create" className="btn btn-primary">+ New Post</Link>
        ) : null}
      </header>

      {!user && (
        <div className="signin-prompt" aria-live="polite">
          <p>
            Welcome to Community Posts — to start posting please{' '}
            <Link to="/login" className="signin-link">log in</Link> or{' '}
            <Link to="/signup" className="signin-link">sign up</Link>.
          </p>
        </div>
      )}

      <div className="controls">
        <input
          type="text"
          placeholder="Search by title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="sort-select"
        >
          <option value="created_at">Newest first</option>
          <option value="upvotes">Most upvoted</option>
        </select>
      </div>

      {loading ? (
        <p className="status-text">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="status-text">No posts found.</p>
      ) : (
        <ul className="post-list">
          {filtered.map((post) => (
            <li key={post.id} className="post-card">
              <Link to={`/posts/${post.id}`} className="post-title">
                {post.title}
              </Link>
              <div className="post-meta">
                <span className="post-author">Posted by {post.author_email}</span>
                <span className="post-date">{formatDate(post.created_at)}</span>
                <span className="post-upvotes">▲ {post.upvotes}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
