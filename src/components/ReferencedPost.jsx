import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Spinner from './Spinner';

const FLAG_LABELS = { question: 'Question', opinion: 'Opinion', discussion: 'Discussion', news: 'News' };

export default function ReferencedPost({ postId }) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!postId) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data, error: err } = await supabase
        .from('posts')
        .select('id, title, content, author_email, created_at, upvotes, flag')
        .eq('id', postId)
        .single();
      if (cancelled) return;
      if (err || !data) setError('Could not load referenced post.');
      else setPost(data);
      setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [postId]);

  if (loading) return (
    <div className="ref-post-wrap">
      <Spinner size="sm" label="Loading reference…" />
    </div>
  );
  if (error || !post) return (
    <div className="ref-post-wrap ref-post-error">
      {error || 'Referenced post not found.'}
    </div>
  );

  return (
    <div className="ref-post-wrap">
      <p className="ref-post-label">↩ References</p>
      <Link to={`/posts/${post.id}`} className="ref-post-card">
        <div className="ref-post-header">
          {post.flag && (
            <span className={`flag-badge flag-${post.flag}`}>{FLAG_LABELS[post.flag]}</span>
          )}
          <span className="ref-post-author">{post.author_email}</span>
          <span className="ref-post-date">{new Date(post.created_at).toLocaleDateString()}</span>
        </div>
        <h4 className="ref-post-title">{post.title}</h4>
        {post.content && (
          <p className="ref-post-content">
            {post.content.length > 180 ? post.content.slice(0, 180) + '…' : post.content}
          </p>
        )}
        <div className="ref-post-footer">
          <span className="ref-post-upvotes">▲ {post.upvotes}</span>
          <span className="ref-post-link">View original →</span>
        </div>
      </Link>
    </div>
  );
}
