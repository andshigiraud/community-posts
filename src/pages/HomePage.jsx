import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

function formatDate(dateString) {
  return new Date(dateString).toLocaleString();
}

export default function HomePage() {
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
      <header className="page-header">
        <h1>Community Posts</h1>
        <Link to="/create" className="btn btn-primary">+ New Post</Link>
      </header>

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
                <span>{formatDate(post.created_at)}</span>
                <span>▲ {post.upvotes}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
