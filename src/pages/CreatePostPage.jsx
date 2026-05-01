import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export default function CreatePostPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="container">
        <div className="create-form">
          <h2>Sign in to create a post</h2>
          <p>You must be logged in to create posts.</p>
          <Link to="/login" className="btn btn-primary" style={{ textDecoration: 'none', textAlign: 'center', display: 'inline-block' }}>
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (imageUrl && !isValidUrl(imageUrl)) {
      setError('Image URL must be a valid URL (e.g. https://example.com/image.jpg).');
      return;
    }

    setSubmitting(true);
    const { data, error: supaError } = await supabase
      .from('posts')
      .insert({
        title: title.trim(),
        content: content.trim() || null,
        image_url: imageUrl.trim() || null,
        user_id: user.id,
        author_email: user.email,
      })
      .select()
      .single();

    setSubmitting(false);

    if (supaError) {
      console.error('Supabase insert error:', supaError);
      setError(`Failed to create post: ${supaError.message}`);
      return;
    }

    navigate(`/posts/${data.id}`);
  }

  return (
    <div className="container">
      <Link to="/" className="back-link">← Back to feed</Link>
      <h1>Create a Post</h1>

      <form onSubmit={handleSubmit} className="create-form">
        {error && <p className="error">{error}</p>}

        <label>
          Title *
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Post title"
          />
        </label>

        <label>
          Content
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Post content (optional)"
            rows={5}
          />
        </label>

        <label>
          Image URL
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... (optional)"
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Posting...' : 'Create Post'}
          </button>
        </div>
      </form>
    </div>
  );
}
