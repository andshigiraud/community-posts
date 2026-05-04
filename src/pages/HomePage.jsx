import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import Spinner from '../components/Spinner';

function formatDate(dateString) {
  return new Date(dateString).toLocaleString();
}

const FLAG_FILTERS = [
  { value: '',           label: 'All' },
  { value: 'question',   label: '❓ Question' },
  { value: 'opinion',    label: '💬 Opinion' },
  { value: 'discussion', label: '🗣️ Discussion' },
  { value: 'news',       label: '📰 News' },
];

const FLAG_LABELS = { question: 'Question', opinion: 'Opinion', discussion: 'Discussion', news: 'News' };

export default function HomePage() {
  const { user, showWelcome, clearWelcome } = useAuth();
  const { feedView } = usePreferences();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [flagFilter, setFlagFilter] = useState('');

  useEffect(() => {
    fetchPosts();
  }, [sortBy, flagFilter]);

  async function fetchPosts() {
    setLoading(true);
    
    // If a specific flag is selected, fetch only that table to guarantee strict filtering
    let allPosts = [];
    if (flagFilter) {
      const tmap = { question: 'questions', discussion: 'discussions', opinion: 'opinions', news: 'news' };
      const table = tmap[flagFilter];
      if (table) {
        const res = await supabase.from(table).select('*');
        if (res.error) console.error('Fetch filtered table error:', res.error);
        if (res.data) allPosts = res.data.map(p => ({ ...p, contentType: flagFilter, source: table }));
      } else {
        // fallback: fetch posts table when flagFilter isn't mapped
        const res = await supabase.from('posts').select('*');
        if (res.data) allPosts = res.data.map(p => ({ ...p, contentType: p.flag || 'posts', source: 'posts' }));
      }
    } else {
      // Fetch from all tables
      const [postsResult, questionsResult, discussionsResult, opinionsResult, newsResult] = await Promise.all([
        supabase.from('posts').select('*'),
        supabase.from('questions').select('*'),
        supabase.from('discussions').select('*'),
        supabase.from('opinions').select('*'),
        supabase.from('news').select('*'),
      ]);
      
      // Add posts with type field
      if (postsResult.data) {
        allPosts = allPosts.concat(postsResult.data.map(p => ({ ...p, contentType: p.flag || 'posts', source: 'posts' })));
      }
      // Add questions with type 'question'
      if (questionsResult.data) {
        allPosts = allPosts.concat(questionsResult.data.map(p => ({ ...p, contentType: 'question', source: 'questions' })));
      }
      // Add discussions with type 'discussion'
      if (discussionsResult.data) {
        allPosts = allPosts.concat(discussionsResult.data.map(p => ({ ...p, contentType: 'discussion', source: 'discussions' })));
      }
      // Add opinions with type 'opinion'
      if (opinionsResult.data) {
        allPosts = allPosts.concat(opinionsResult.data.map(p => ({ ...p, contentType: 'opinion', source: 'opinions' })));
      }
      // Add news with type 'news'
      if (newsResult.data) {
        allPosts = allPosts.concat(newsResult.data.map(p => ({ ...p, contentType: 'news', source: 'news' })));
      }
    }
    
    // Sort by the selected field
    allPosts.sort((a, b) => {
      const aVal = a[sortBy];
      const bVal = b[sortBy];
      if (typeof aVal === 'string') {
        return bVal.localeCompare(aVal); // descending for strings
      }
      return (bVal || 0) - (aVal || 0); // descending for numbers
    });
    
    setPosts(allPosts);
    setLoading(false);
  }

  const filtered = posts.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase());
    let matchesFlag = true;
    if (flagFilter) {
      // When a specific flag is selected, only show posts from that table (not posts table with matching flag)
      const tableMap = { question: 'questions', discussion: 'discussions', opinion: 'opinions', news: 'news' };
      matchesFlag = p.source === (tableMap[flagFilter] || 'posts');
    }
    return matchesSearch && matchesFlag;
  });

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
        {user && <Link to="/create" className="btn btn-primary">+ New Post</Link>}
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

      <div className="flag-filters">
        {FLAG_FILTERS.map((f) => (
          <button
            key={f.value}
            className={`flag-filter-btn${flagFilter === f.value ? ' flag-filter-active' : ''}${f.value ? ` flag-filter-${f.value}` : ''}`}
            onClick={() => setFlagFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="spinner-center">
          <Spinner size="lg" label="Loading posts…" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="status-text">No posts found.</p>
      ) : (
        <ul className="post-list">
          {filtered.map((post) => (
            <li key={post.id} className={`post-card${feedView === 'compact' ? ' post-card-compact' : ''}`}>
              {(post.contentType !== 'posts' || post.referenced_post_id) && (
                <div className="post-card-badges">
                  {post.contentType !== 'posts' && (
                    <span className={`flag-badge flag-${post.contentType}`}>{FLAG_LABELS[post.contentType]}</span>
                  )}
                  {post.referenced_post_id && (
                    <span className="repost-badge">↩ Repost</span>
                  )}
                </div>
              )}

              <Link to={`/posts/${post.id}${post.contentType !== 'posts' ? `?type=${post.contentType}` : ''}`} className="post-title">
                {post.title}
              </Link>

              {feedView === 'full' && post.content && (
                <p className="post-excerpt">
                  {post.content.length > 220 ? post.content.slice(0, 220) + '…' : post.content}
                </p>
              )}

              {feedView === 'full' && post.image_url && (
                <img src={post.image_url} alt="" className="post-card-thumb" loading="lazy" />
              )}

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
