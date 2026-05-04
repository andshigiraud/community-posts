import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

function isValidUrl(url) {
  try { new URL(url); return true; } catch { return false; }
}

function isValidUUID(str) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

const FLAG_OPTIONS = [
  { value: '',           label: 'None' },
  { value: 'question',   label: '❓ Question' },
  { value: 'opinion',    label: '💬 Opinion' },
  { value: 'discussion', label: '🗣️ Discussion' },
  { value: 'news',       label: '📰 News' },
];

export default function CreatePostPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [flag, setFlag] = useState('');
  const [imageMode, setImageMode] = useState('url');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [referencedId, setReferencedId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="container">
        <div className="create-form">
          <h2>Sign in to create a post</h2>
          <p>You must be logged in to create posts.</p>
          <Link
            to="/login"
            className="btn btn-primary"
            style={{ textDecoration: 'none', textAlign: 'center', display: 'inline-block' }}
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!title.trim()) { setError('Title is required.'); return; }
    if (imageMode === 'url' && imageUrl && !isValidUrl(imageUrl)) {
      setError('Image URL must be a valid URL.'); return;
    }
    if (videoUrl && !isValidUrl(videoUrl)) {
      setError('Video URL must be a valid URL.'); return;
    }
    const refId = referencedId.trim() || null;
    if (refId && !isValidUUID(refId)) {
      setError("Referenced post ID must be a valid UUID (find it in the post's URL)."); return;
    }

    setSubmitting(true);

    let finalImageUrl = null;

    if (imageMode === 'url' && imageUrl.trim()) {
      finalImageUrl = imageUrl.trim();
    } else if (imageMode === 'upload' && imageFile) {
      const ext = imageFile.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { data: upData, error: upErr } = await supabase.storage
        .from('post-images')
        .upload(path, imageFile, { contentType: imageFile.type });
      if (upErr) {
        setError(`Image upload failed: ${upErr.message}`);
        setSubmitting(false);
        return;
      }
      const { data: { publicUrl } } = supabase.storage.from('post-images').getPublicUrl(upData.path);
      finalImageUrl = publicUrl;
    }

    // Determine which table to use BEFORE validation
    let tableName = 'posts';
    if (flag === 'question') tableName = 'questions';
    else if (flag === 'discussion') tableName = 'discussions';
    else if (flag === 'opinion') tableName = 'opinions';
    else if (flag === 'news') tableName = 'news';

    // Validate referenced post exists in the SAME table
    if (refId) {
      const { error: refErr } = await supabase.from(tableName).select('id').eq('id', refId).single();
      if (refErr) {
        setError('Referenced post not found. Double-check the post ID.');
        setSubmitting(false);
        return;
      }
    }

    // Build the insert object
    const insertData = {
      title: title.trim(),
      content: content.trim() || null,
      image_url: finalImageUrl,
      video_url: videoUrl.trim() || null,
      user_id: user.id,
      author_email: user.email,
    };

    // Add flag only to posts table
    if (tableName === 'posts') {
      insertData.flag = flag || null;
      insertData.referenced_post_id = refId;
    } else {
      // For other tables, still store referenced_post_id
      insertData.referenced_post_id = refId;
    }

    const { data, error: supaError } = await supabase
      .from(tableName)
      .insert(insertData)
      .select()
      .single();

    setSubmitting(false);

    if (supaError) {
      setError(`Failed to create post: ${supaError.message}`);
      return;
    }

    // Redirect with type parameter so PostPage knows which table to query
    const typeParam = flag ? `?type=${flag}` : '';
    navigate(`/posts/${data.id}${typeParam}`);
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
          Post Type
          <select
            value={flag}
            onChange={(e) => setFlag(e.target.value)}
            className="flag-select"
          >
            {FLAG_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>

        <div className="image-field-group">
          <div className="image-mode-toggle">
            <span className="form-sublabel">Image</span>
            <div className="toggle-btns">
              <button
                type="button"
                className={`btn btn-sm toggle-btn${imageMode === 'url' ? ' toggle-btn-active' : ''}`}
                onClick={() => setImageMode('url')}
              >
                URL
              </button>
              <button
                type="button"
                className={`btn btn-sm toggle-btn${imageMode === 'upload' ? ' toggle-btn-active' : ''}`}
                onClick={() => setImageMode('upload')}
              >
                Upload
              </button>
            </div>
          </div>

          {imageMode === 'url' ? (
            <label>
              Image URL
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... (optional)"
              />
            </label>
          ) : (
            <label>
              Image File
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files[0] || null)}
                className="file-input"
              />
            </label>
          )}
        </div>

        <label>
          Video URL
          <input
            type="text"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://youtube.com/watch?v=... (optional)"
          />
          <span className="field-hint">YouTube links are embedded automatically.</span>
        </label>

        <label>
          Reference a Post (optional)
          <input
            type="text"
            value={referencedId}
            onChange={(e) => setReferencedId(e.target.value)}
            placeholder="Paste a post ID (UUID) to link it"
          />
          <span className="field-hint">
            Find a post's ID in its URL: /posts/<em>id-here</em>
          </span>
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? (
              <><Spinner size="sm" label="" />{' '}Creating…</>
            ) : (
              'Create Post'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
