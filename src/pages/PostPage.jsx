import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

function formatDate(dateString) {
  return new Date(dateString).toLocaleString();
}

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export default function PostPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editError, setEditError] = useState('');

  useEffect(() => {
    if (id) {
      fetchPost();
      fetchComments();
    }
  }, [id]);

  async function fetchPost() {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) console.error('Fetch post error:', error);
    if (!error && data) {
      setPost(data);
      setEditTitle(data.title);
      setEditContent(data.content ?? '');
      setEditImageUrl(data.image_url ?? '');
    }
    setLoading(false);
  }

  async function fetchComments() {
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('post_id', id)
      .order('created_at', { ascending: true });

    if (data) setComments(data);
  }

  async function handleUpvote() {
    if (!post) return;
    const { data } = await supabase
      .from('posts')
      .update({ upvotes: post.upvotes + 1 })
      .eq('id', post.id)
      .select()
      .single();

    if (data) setPost(data);
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmittingComment(true);

    const { data } = await supabase
      .from('comments')
      .insert({ post_id: id, content: newComment.trim() })
      .select()
      .single();

    if (data) {
      setComments((prev) => [...prev, data]);
      setNewComment('');
    }
    setSubmittingComment(false);
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this post?')) return;
    await supabase.from('posts').delete().eq('id', id);
    navigate('/');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setEditError('');

    if (!editTitle.trim()) {
      setEditError('Title is required.');
      return;
    }
    if (editImageUrl && !isValidUrl(editImageUrl)) {
      setEditError('Image URL must be a valid URL.');
      return;
    }

    const { data, error: updateError } = await supabase
      .from('posts')
      .update({
        title: editTitle.trim(),
        content: editContent.trim() || null,
        image_url: editImageUrl.trim() || null,
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('Supabase update error:', updateError);
      setEditError(`Failed to save: ${updateError.message}`);
      return;
    }
    if (data) {
      setPost(data);
      setEditing(false);
    }
  }

  if (loading) return <div className="container"><p className="status-text">Loading...</p></div>;
  if (!post) return <div className="container"><p className="status-text">Post not found.</p></div>;

  return (
    <div className="container">
      <Link to="/" className="back-link">← Back to feed</Link>

      {editing ? (
        <form onSubmit={handleSaveEdit} className="edit-form">
          <h2>Edit Post</h2>
          {editError && <p className="error">{editError}</p>}

          <label>
            Title *
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Post title"
            />
          </label>

          <label>
            Content
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={4}
              placeholder="Post content (optional)"
            />
          </label>

          <label>
            Image URL
            <input
              value={editImageUrl}
              onChange={(e) => setEditImageUrl(e.target.value)}
              placeholder="https://... (optional)"
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Save</button>
            <button type="button" className="btn" onClick={() => { setEditing(false); setEditError(''); }}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="post-detail">
          <h1>{post.title}</h1>
          <div className="post-meta">
            <span>{formatDate(post.created_at)}</span>
            <button onClick={handleUpvote} className="upvote-btn">▲ {post.upvotes}</button>
          </div>

          <div className="post-actions">
            <button className="btn" onClick={() => setEditing(true)}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>

          {post.image_url && (
            <img src={post.image_url} alt="Post" className="post-image" />
          )}

          {post.content && (
            <p className="post-content">{post.content}</p>
          )}
        </div>
      )}

      <section className="comments-section">
        <h2>Comments ({comments.length})</h2>

        <form onSubmit={handleAddComment} className="comment-form">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            rows={3}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submittingComment || !newComment.trim()}
          >
            {submittingComment ? 'Posting...' : 'Add Comment'}
          </button>
        </form>

        {comments.length === 0 ? (
          <p className="status-text">No comments yet. Be the first!</p>
        ) : (
          <ul className="comment-list">
            {comments.map((comment) => (
              <li key={comment.id} className="comment">
                <p>{comment.content}</p>
                <span className="comment-date">{formatDate(comment.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
