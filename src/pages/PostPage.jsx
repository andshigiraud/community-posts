import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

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
  const { user } = useAuth();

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
    // Anyone can upvote - no authentication required by default
    // This increments the upvotes counter for the post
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
    if (!user) {
      alert('You must be logged in to comment.');
      return;
    }

    setSubmittingComment(true);

    const { data } = await supabase
      .from('comments')
      .insert({ 
        post_id: id, 
        content: newComment.trim(),
        user_id: user.id,
        author_email: user.email,
      })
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

  // Check if current user is the post owner
  const isOwner = user && user.id === post.user_id;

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

          <div className="post-meta-detail">
            <div className="post-author-date">
              <p><strong>Posted by:</strong> {post.author_email}</p>
              <p><strong>Date:</strong> {formatDate(post.created_at)}</p>
            </div>
          </div>

          <div className="post-actions">
            <button onClick={handleUpvote} className="upvote-btn">▲ {post.upvotes}</button>
            {isOwner && (
              <>
                <button className="btn" onClick={() => setEditing(true)}>Edit</button>
                <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
              </>
            )}
          </div>

          {post.image_url && (
            <img src={post.image_url} alt={post.title} className="post-image" />
          )}

          {post.content && (
            <div className="post-content">
              {post.content}
            </div>
          )}

          <hr />

          <div className="comments-section">
            <h2>Comments</h2>

            {user ? (
              <form onSubmit={handleAddComment} className="comment-form">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                />
                <button type="submit" className="btn btn-primary" disabled={submittingComment}>
                  {submittingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </form>
            ) : (
              <p style={{ color: '#6b7280' }}>
                <Link to="/login" style={{ color: '#4f46e5' }}>Sign in</Link> to leave a comment.
              </p>
            )}

            {comments.length === 0 ? (
              <p className="status-text">No comments yet.</p>
            ) : (
              <ul className="comment-list">
                {comments.map((comment) => (
                  <li key={comment.id} className="comment-item">
                    <div className="comment-header">
                      <strong className="comment-author">{comment.author_email}</strong>
                      <span className="comment-date">{formatDate(comment.created_at)}</span>
                    </div>
                    <p className="comment-content">{comment.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
