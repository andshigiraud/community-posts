import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import ReferencedPost from '../components/ReferencedPost';

function formatDate(dateString) {
  return new Date(dateString).toLocaleString();
}

function isValidUrl(url) {
  try { new URL(url); return true; } catch { return false; }
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/shorts\/))([A-Za-z0-9_-]{11})/
  );
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

const FLAG_LABELS = {
  question: 'Question',
  opinion: 'Opinion',
  discussion: 'Discussion',
  news: 'News',
};

const FLAG_OPTIONS = [
  { value: '',           label: 'None' },
  { value: 'question',   label: '❓ Question' },
  { value: 'opinion',    label: '💬 Opinion' },
  { value: 'discussion', label: '🗣️ Discussion' },
  { value: 'news',       label: '📰 News' },
];

export default function PostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const searchParams = new URLSearchParams(window.location.search);
  const type = searchParams.get('type') || 'posts'; // default to 'posts' if no type

  // Map type to table name
  const tableMap = {
    question: 'questions',
    discussion: 'discussions',
    opinion: 'opinions',
    news: 'news',
    posts: 'posts',
  };
  const tableName = tableMap[type] || 'posts';

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);

  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [userLiked, setUserLiked] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);
  const [commentLikesCounts, setCommentLikesCounts] = useState({});
  const [commentUserLiked, setCommentUserLiked] = useState({});
  const [postUnlikesCount, setPostUnlikesCount] = useState(0);
  const [userUnliked, setUserUnliked] = useState(false);
  const [commentUnlikesCounts, setCommentUnlikesCounts] = useState({});
  const [commentUserUnliked, setCommentUserUnliked] = useState({});

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editFlag, setEditFlag] = useState('');
  const [editImageMode, setEditImageMode] = useState('url');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editImageFile, setEditImageFile] = useState(null);
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    if (id) {
      fetchPost();
      fetchComments();
      fetchLikeState();
      fetchUnlikeState();
    }
  }, [id, tableName, user?.id]);

  async function fetchLikeState() {
    if (!user) {
      setUserLiked(false);
      return;
    }

    const { data, error } = await supabase
      .from('post_likes')
      .select('id')
      .eq('content_type', tableName)
      .eq('post_id', String(id))
      .eq('user_id', user.id)
      .limit(1);

    if (error) {
      console.error('Fetch like state error:', error);
      setUserLiked(false);
      return;
    }

    setUserLiked((data?.length || 0) > 0);
  }

  async function fetchUnlikeState() {
    // fetch post unlike count
    const { count, error: countError } = await supabase
      .from('post_unlikes')
      .select('*', { head: true, count: 'exact' })
      .eq('content_type', tableName)
      .eq('post_id', String(id));
    if (countError) console.error('Fetch post unlikes count error:', countError);
    setPostUnlikesCount(count || 0);

    if (!user) {
      setUserUnliked(false);
      return;
    }

    const { data: udata, error: uerr } = await supabase
      .from('post_unlikes')
      .select('id')
      .eq('content_type', tableName)
      .eq('post_id', String(id))
      .eq('user_id', user.id)
      .limit(1);
    if (uerr) console.error('Fetch user unlike state error:', uerr);
    setUserUnliked((udata?.length || 0) > 0);
  }

  async function fetchPost() {
    setLoading(true);
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .eq('id', id)
      .single();

    if (error) console.error('Fetch post error:', error);
    if (!error && data) {
      setPost(data);
      setEditTitle(data.title);
      setEditContent(data.content ?? '');
      setEditImageUrl(data.image_url ?? '');
      setEditVideoUrl(data.video_url ?? '');
      setEditFlag(data.flag ?? '');
    }
    setLoading(false);
  }

  async function fetchComments() {
    setCommentsLoading(true);
    
    // Determine comment table name based on content type
    let commentTableName = 'comments'; // default for posts
    if (type === 'question') commentTableName = 'question_comments';
    else if (type === 'discussion') commentTableName = 'discussion_comments';
    else if (type === 'opinion') commentTableName = 'opinion_comments';
    else if (type === 'news') commentTableName = 'news_comments';
    
    // Get the ID column name for the foreign key
    let idColumnName = 'post_id'; // default
    if (type === 'question') idColumnName = 'question_id';
    else if (type === 'discussion') idColumnName = 'discussion_id';
    else if (type === 'opinion') idColumnName = 'opinion_id';
    else if (type === 'news') idColumnName = 'news_id';
    
    const { data } = await supabase
      .from(commentTableName)
      .select('*')
      .eq(idColumnName, id)
      .order('created_at', { ascending: true });

    // Initialize like/unlike counts and user-like/unlike state for comments
    if (data) {
      const ids = data.map((c) => String(c.id));
      const likeCounts = {};
      const unlikeCounts = {};
      const userLikedMap = {};
      const userUnlikedMap = {};

      if (ids.length > 0) {
        // Fetch like and unlike counts per comment (simple loop; acceptable for small lists)
        for (const cid of ids) {
          const { count: likeCount } = await supabase
            .from('comment_likes')
            .select('*', { head: true, count: 'exact' })
            .eq('comment_table', commentTableName)
            .eq('comment_id', cid);
          likeCounts[cid] = likeCount || 0;

          const { count: unlikeCount } = await supabase
            .from('comment_unlikes')
            .select('*', { head: true, count: 'exact' })
            .eq('comment_table', commentTableName)
            .eq('comment_id', cid);
          unlikeCounts[cid] = unlikeCount || 0;
        }

        // If user is logged in, fetch which comments the user liked/unliked
        if (user) {
          const { data: liked } = await supabase
            .from('comment_likes')
            .select('comment_id')
            .eq('comment_table', commentTableName)
            .eq('user_id', user.id)
            .in('comment_id', ids);
          (liked || []).forEach((l) => { userLikedMap[String(l.comment_id)] = true; });

          const { data: unliked } = await supabase
            .from('comment_unlikes')
            .select('comment_id')
            .eq('comment_table', commentTableName)
            .eq('user_id', user.id)
            .in('comment_id', ids);
          (unliked || []).forEach((l) => { userUnlikedMap[String(l.comment_id)] = true; });
        }
      }

      setCommentLikesCounts(likeCounts);
      setCommentUserLiked(userLikedMap);
      setCommentUnlikesCounts(unlikeCounts);
      setCommentUserUnliked(userUnlikedMap);
    }

    if (data) setComments(data);
    setCommentsLoading(false);
  }

  async function handleLikeComment(commentId) {
    if (!user) { alert('You must be logged in to like comments.'); return; }
    const commentTableName = type === 'question' ? 'question_comments' : type === 'discussion' ? 'discussion_comments' : type === 'opinion' ? 'opinion_comments' : type === 'news' ? 'news_comments' : 'comments';
    const cid = String(commentId);

    // Insert like
    const { error } = await supabase.from('comment_likes').insert({
      comment_table: commentTableName,
      comment_id: cid,
      user_id: user.id,
    });
    if (error) { console.error('Like comment error:', error); alert(`Failed to like comment: ${error.message}`); return; }

    // Recount and update comment upvotes
    const { count } = await supabase
      .from('comment_likes')
      .select('*', { head: true, count: 'exact' })
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid);

    await supabase.from(commentTableName).update({ upvotes: count || 0 }).eq('id', cid);

    setCommentLikesCounts((prev) => ({ ...prev, [cid]: count || 0 }));
    setCommentUserLiked((prev) => ({ ...prev, [cid]: true }));
  }

  async function handleUnlikeComment(commentId) {
    if (!user) { alert('You must be logged in to unlike comments.'); return; }
    const commentTableName = type === 'question' ? 'question_comments' : type === 'discussion' ? 'discussion_comments' : type === 'opinion' ? 'opinion_comments' : type === 'news' ? 'news_comments' : 'comments';
    const cid = String(commentId);

    const { error } = await supabase
      .from('comment_likes')
      .delete()
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid)
      .eq('user_id', user.id);
    if (error) { console.error('Unlike comment error:', error); alert(`Failed to unlike comment: ${error.message}`); return; }

    const { count } = await supabase
      .from('comment_likes')
      .select('*', { head: true, count: 'exact' })
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid);

    await supabase.from(commentTableName).update({ upvotes: count || 0 }).eq('id', cid);

    setCommentLikesCounts((prev) => ({ ...prev, [cid]: count || 0 }));
    setCommentUserLiked((prev) => ({ ...prev, [cid]: false }));
  }

  async function handleAddCommentUnlike(commentId) {
    if (!user) { alert('You must be logged in to unlike comments.'); return; }
    const commentTableName = type === 'question' ? 'question_comments' : type === 'discussion' ? 'discussion_comments' : type === 'opinion' ? 'opinion_comments' : type === 'news' ? 'news_comments' : 'comments';
    const cid = String(commentId);

    // remove any existing like by this user
    await supabase.from('comment_likes').delete()
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid)
      .eq('user_id', user.id);

    const { error } = await supabase.from('comment_unlikes').insert({
      comment_table: commentTableName,
      comment_id: cid,
      user_id: user.id,
    });
    if (error) { console.error('Add comment unlike error:', error); alert(`Failed to unlike comment: ${error.message}`); return; }

    const { count } = await supabase
      .from('comment_unlikes')
      .select('*', { head: true, count: 'exact' })
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid);

    setCommentUnlikesCounts((prev) => ({ ...prev, [cid]: count || 0 }));
    setCommentUserUnliked((prev) => ({ ...prev, [cid]: true }));
    setCommentLikesCounts((prev) => ({ ...prev, [cid]: Math.max((prev[cid] || 0) - 1, 0) }));
    setCommentUserLiked((prev) => ({ ...prev, [cid]: false }));
  }

  async function handleRemoveCommentUnlike(commentId) {
    if (!user) { alert('You must be logged in to remove unlike from comments.'); return; }
    const commentTableName = type === 'question' ? 'question_comments' : type === 'discussion' ? 'discussion_comments' : type === 'opinion' ? 'opinion_comments' : type === 'news' ? 'news_comments' : 'comments';
    const cid = String(commentId);

    const { error } = await supabase
      .from('comment_unlikes')
      .delete()
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid)
      .eq('user_id', user.id);
    if (error) { console.error('Remove comment unlike error:', error); alert(`Failed to remove unlike: ${error.message}`); return; }

    const { count } = await supabase
      .from('comment_unlikes')
      .select('*', { head: true, count: 'exact' })
      .eq('comment_table', commentTableName)
      .eq('comment_id', cid);

    setCommentUnlikesCounts((prev) => ({ ...prev, [cid]: count || 0 }));
    setCommentUserUnliked((prev) => ({ ...prev, [cid]: false }));
  }

  async function handleToggleLike() {
    if (!post) return;
    if (!user) {
      alert('You must be logged in to like a post.');
      return;
    }

    setTogglingLike(true);

    const likeFilter = (query) => query
      .eq('content_type', tableName)
      .eq('post_id', String(id))
      .eq('user_id', user.id);

    if (userLiked) {
      const { error } = await likeFilter(supabase.from('post_likes').delete());
      if (error) {
        console.error('Unlike error:', error);
        alert(`Failed to unlike post: ${error.message}`);
        setTogglingLike(false);
        return;
      }
    } else {
      const { error } = await supabase.from('post_likes').insert({
        content_type: tableName,
        post_id: String(id),
        user_id: user.id,
      });
      if (error) {
        console.error('Like error:', error);
        alert(`Failed to like post: ${error.message}`);
        setTogglingLike(false);
        return;
      }
    }

    const { count, error: countError } = await supabase
      .from('post_likes')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', tableName)
      .eq('post_id', String(id));

    if (countError) {
      console.error('Like count error:', countError);
      alert(`Failed to refresh like count: ${countError.message}`);
      setTogglingLike(false);
      return;
    }

    const nextUpvotes = count || 0;

    const { error: updateError } = await supabase
      .from(tableName)
      .update({ upvotes: nextUpvotes })
      .eq('id', id);

    if (updateError) {
      console.error('Upvote sync error:', updateError);
      alert(`Failed to update upvotes: ${updateError.message}`);
      setTogglingLike(false);
      return;
    }

    setPost((prev) => ({ ...prev, upvotes: nextUpvotes }));
    setUserLiked((prev) => !prev);
    setTogglingLike(false);
  }

  async function handleLikePost() {
    if (userLiked) return;
    if (!user) { alert('You must be logged in to like a post.'); return; }
    setTogglingLike(true);
    const { error } = await supabase.from('post_likes').insert({
      content_type: tableName,
      post_id: String(id),
      user_id: user.id,
    });
    if (error) { console.error('Like error:', error); alert(`Failed to like post: ${error.message}`); setTogglingLike(false); return; }
    // refresh count
    const { count, error: countError } = await supabase
      .from('post_likes')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', tableName)
      .eq('post_id', String(id));
    if (countError) { console.error('Like count error:', countError); setTogglingLike(false); return; }
    const nextUpvotes = count || 0;
    await supabase.from(tableName).update({ upvotes: nextUpvotes }).eq('id', id);
    setPost((prev) => ({ ...prev, upvotes: nextUpvotes }));
    setUserLiked(true);
    setTogglingLike(false);
  }

  async function handleUnlikePost() {
    if (!userLiked) return;
    if (!user) { alert('You must be logged in to unlike a post.'); return; }
    setTogglingLike(true);
    const { error } = await supabase.from('post_likes').delete()
      .eq('content_type', tableName)
      .eq('post_id', String(id))
      .eq('user_id', user.id);
    if (error) { console.error('Unlike error:', error); alert(`Failed to unlike post: ${error.message}`); setTogglingLike(false); return; }
    const { count, error: countError } = await supabase
      .from('post_likes')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', tableName)
      .eq('post_id', String(id));
    if (countError) { console.error('Like count error:', countError); setTogglingLike(false); return; }
    const nextUpvotes = count || 0;
    await supabase.from(tableName).update({ upvotes: nextUpvotes }).eq('id', id);
    setPost((prev) => ({ ...prev, upvotes: nextUpvotes }));
    setUserLiked(false);
    setTogglingLike(false);
  }

  async function handleAddPostUnlike() {
    if (userUnliked) return;
    if (!user) { alert('You must be logged in to unlike a post.'); return; }
    setTogglingLike(true);
    // remove any existing like
    await supabase.from('post_likes').delete()
      .eq('content_type', tableName)
      .eq('post_id', String(id))
      .eq('user_id', user.id);

    const { error } = await supabase.from('post_unlikes').insert({
      content_type: tableName,
      post_id: String(id),
      user_id: user.id,
    });
    if (error) { console.error('Add unlike error:', error); alert(`Failed to add unlike: ${error.message}`); setTogglingLike(false); return; }

    const { count, error: countError } = await supabase
      .from('post_unlikes')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', tableName)
      .eq('post_id', String(id));
    if (countError) { console.error('Unlike count error:', countError); setTogglingLike(false); return; }

    setPostUnlikesCount(count || 0);
    setUserUnliked(true);
    setUserLiked(false);
    // reduce like count locally if present
    setPost((prev) => ({ ...prev, upvotes: Math.max((prev.upvotes || 0) - 1, 0) }));
    setTogglingLike(false);
  }

  async function handleRemovePostUnlike() {
    if (!userUnliked) return;
    if (!user) { alert('You must be logged in to remove unlike.'); return; }
    setTogglingLike(true);
    const { error } = await supabase.from('post_unlikes').delete()
      .eq('content_type', tableName)
      .eq('post_id', String(id))
      .eq('user_id', user.id);
    if (error) { console.error('Remove unlike error:', error); alert(`Failed to remove unlike: ${error.message}`); setTogglingLike(false); return; }
    const { count, error: countError } = await supabase
      .from('post_unlikes')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', tableName)
      .eq('post_id', String(id));
    if (countError) { console.error('Unlike count error:', countError); setTogglingLike(false); return; }
    setPostUnlikesCount(count || 0);
    setUserUnliked(false);
    setTogglingLike(false);
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    if (!user) { alert('You must be logged in to comment.'); return; }

    // Determine comment table and ID column based on type
    let commentTableName = 'comments';
    let idColumnName = 'post_id';
    if (type === 'question') { commentTableName = 'question_comments'; idColumnName = 'question_id'; }
    else if (type === 'discussion') { commentTableName = 'discussion_comments'; idColumnName = 'discussion_id'; }
    else if (type === 'opinion') { commentTableName = 'opinion_comments'; idColumnName = 'opinion_id'; }
    else if (type === 'news') { commentTableName = 'news_comments'; idColumnName = 'news_id'; }

    setSubmittingComment(true);
    const insertData = {
      content: newComment.trim(),
      user_id: user.id,
      author_email: user.email,
    };
    insertData[idColumnName] = id;

    const { data } = await supabase
      .from(commentTableName)
      .insert(insertData)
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
    await supabase.from(tableName).delete().eq('id', id);
    navigate('/');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setEditError('');

    if (!editTitle.trim()) { setEditError('Title is required.'); return; }
    if (editImageMode === 'url' && editImageUrl && !isValidUrl(editImageUrl)) {
      setEditError('Image URL must be a valid URL.'); return;
    }
    if (editVideoUrl && !isValidUrl(editVideoUrl)) {
      setEditError('Video URL must be a valid URL.'); return;
    }

    setSaving(true);

    let finalImageUrl = editImageMode === 'url' ? (editImageUrl.trim() || null) : null;

    if (editImageMode === 'upload' && editImageFile) {
      const ext = editImageFile.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { data: upData, error: upErr } = await supabase.storage
        .from('post-images')
        .upload(path, editImageFile, { contentType: editImageFile.type });
      if (upErr) {
        setEditError(`Image upload failed: ${upErr.message}`);
        setSaving(false);
        return;
      }
      const { data: { publicUrl } } = supabase.storage
        .from('post-images')
        .getPublicUrl(upData.path);
      finalImageUrl = publicUrl;
    } else if (editImageMode === 'url') {
      finalImageUrl = editImageUrl.trim() || null;
    } else {
      // upload mode but no new file picked — keep existing image
      finalImageUrl = post.image_url;
    }

    const updateData = {
      title: editTitle.trim(),
      content: editContent.trim() || null,
      image_url: finalImageUrl,
      video_url: editVideoUrl.trim() || null,
    };

    // Only add flag field if it's the posts table
    if (tableName === 'posts') {
      updateData.flag = editFlag || null;
    }

    const { data, error: updateError } = await supabase
      .from(tableName)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    setSaving(false);

    if (updateError) {
      setEditError(`Failed to save: ${updateError.message}`);
      return;
    }
    if (data) {
      setPost(data);
      setEditing(false);
      setEditError('');
    }
  }

  async function handleGenerateSummary() {
    setGeneratingSummary(true);
    setSummaryError('');

    try {
      const { data, error } = await supabase.functions.invoke('generate-summary', {
        body: { postId: id, contentType: type },
      });
      if (error) {
        let detailed = error.message;
        if (error.context) {
          try {
            const body = await error.context.json();
            detailed = body?.error || detailed;
          } catch {
            // Keep original message if response body is not JSON.
          }
        }
        throw new Error(detailed);
      }
      if (data?.summary) {
        setPost((prev) => ({ ...prev, ai_summary: data.summary }));
      }
    } catch (err) {
      setSummaryError(err.message || 'Failed to generate summary. Check your edge function setup.');
    }

    setGeneratingSummary(false);
  }

  if (loading) {
    return (
      <div className="container">
        <div className="spinner-center">
          <Spinner size="lg" label="Loading post…" />
        </div>
      </div>
    );
  }
  if (!post) {
    return <div className="container"><p className="status-text">Post not found.</p></div>;
  }

  const isOwner = user && user.id === post.user_id;
  const embedUrl = getYouTubeEmbedUrl(post.video_url);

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
            Post Type
            <select
              value={editFlag}
              onChange={(e) => setEditFlag(e.target.value)}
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
                  className={`btn btn-sm toggle-btn${editImageMode === 'url' ? ' toggle-btn-active' : ''}`}
                  onClick={() => setEditImageMode('url')}
                >
                  URL
                </button>
                <button
                  type="button"
                  className={`btn btn-sm toggle-btn${editImageMode === 'upload' ? ' toggle-btn-active' : ''}`}
                  onClick={() => setEditImageMode('upload')}
                >
                  Upload
                </button>
              </div>
            </div>

            {editImageMode === 'url' ? (
              <label>
                Image URL
                <input
                  value={editImageUrl}
                  onChange={(e) => setEditImageUrl(e.target.value)}
                  placeholder="https://... (optional)"
                />
              </label>
            ) : (
              <label>
                Image File
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditImageFile(e.target.files[0] || null)}
                  className="file-input"
                />
                {post.image_url && !editImageFile && (
                  <span className="field-hint">No new file chosen — current image kept.</span>
                )}
              </label>
            )}
          </div>

          <label>
            Video URL
            <input
              value={editVideoUrl}
              onChange={(e) => setEditVideoUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=... (optional)"
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><Spinner size="sm" label="" />{' '}Saving…</> : 'Save'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => { setEditing(false); setEditError(''); }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="post-detail">
          {(post.flag || post.referenced_post_id) && (
            <div className="post-detail-badges">
              {post.flag && (
                <span className={`flag-badge flag-${post.flag}`}>{FLAG_LABELS[post.flag]}</span>
              )}
              {post.referenced_post_id && (
                <span className="repost-badge">↩ Repost</span>
              )}
            </div>
          )}

          <h1>{post.title}</h1>

          <div className="post-meta-detail">
            <div className="post-author-date">
              <p><strong>Posted by:</strong> {post.author_email}</p>
              <p><strong>Date:</strong> {formatDate(post.created_at)}</p>
            </div>
          </div>

          <div className="post-actions">
            <button onClick={async () => {
              // when liking, remove any existing explicit unlike
              if (user) await supabase.from('post_unlikes').delete()
                .eq('content_type', tableName)
                .eq('post_id', String(id))
                .eq('user_id', user.id);
              handleLikePost();
            }} className="btn" disabled={togglingLike || userLiked}>
              👍 Like ({post.upvotes || 0})
            </button>
            <button onClick={async () => { handleAddPostUnlike(); }} className="btn" disabled={togglingLike || userUnliked}>
              👎 Unlike ({postUnlikesCount || 0})
            </button>
            <button onClick={async () => { handleRemovePostUnlike(); }} className="btn" disabled={togglingLike || !userUnliked} style={{ marginLeft: '8px' }}>
              ✖ Remove Unlike
            </button>
            {isOwner && (
              <>
                <button className="btn" onClick={() => setEditing(true)}>Edit</button>
                <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
              </>
            )}
          </div>

          {post.referenced_post_id && (
            <ReferencedPost postId={post.referenced_post_id} />
          )}

          {post.image_url && (
            <img src={post.image_url} alt={post.title} className="post-image" />
          )}

          {embedUrl ? (
            <div className="video-wrap">
              <iframe
                src={embedUrl}
                title="Embedded video"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="video-iframe"
              />
            </div>
          ) : post.video_url ? (
            <div className="video-link-wrap">
              <a
                href={post.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="video-ext-link"
              >
                ▶ Watch video
              </a>
            </div>
          ) : null}

          {post.content && (
            <div className="post-content">{post.content}</div>
          )}

          <div className="ai-summary-section">
            <div className="ai-summary-header">
              <h3>AI Summary</h3>
              <button
                className="btn btn-sm btn-ai"
                onClick={handleGenerateSummary}
                disabled={generatingSummary}
              >
                {generatingSummary
                  ? <><Spinner size="sm" label="" />{' '}Generating…</>
                  : post.ai_summary
                    ? '↺ Regenerate'
                    : '✦ Generate Summary'}
              </button>
            </div>
            {summaryError && <p className="ai-summary-error">{summaryError}</p>}
            {generatingSummary && !post.ai_summary && (
              <div className="ai-summary-loading">
                <Spinner size="md" label="Generating AI summary…" />
              </div>
            )}
            {post.ai_summary && (
              <div className="ai-summary-content">
                <p>{post.ai_summary}</p>
              </div>
            )}
            {!post.ai_summary && !generatingSummary && !summaryError && (
              <p className="ai-summary-hint">
                Click Generate Summary to get an AI-written overview of this post and its comments.
              </p>
            )}
          </div>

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
                  {submittingComment
                    ? <><Spinner size="sm" label="" />{' '}Posting…</>
                    : 'Post Comment'}
                </button>
              </form>
            ) : (
              <p className="comments-signin">
                <Link to="/login">Sign in</Link> to leave a comment.
              </p>
            )}

            {commentsLoading ? (
              <div className="spinner-center" style={{ marginTop: '16px' }}>
                <Spinner size="md" label="Loading comments…" />
              </div>
            ) : comments.length === 0 ? (
              <p className="status-text comments-empty">No comments yet.</p>
            ) : (
              <ul className="comment-list">
                {comments.map((comment) => {
                  const cid = String(comment.id);
                  const liked = !!commentUserLiked[cid];
                  const count = commentLikesCounts[cid] ?? comment.upvotes ?? 0;
                  return (
                    <li key={comment.id} className="comment-item">
                      <div className="comment-header">
                        <strong className="comment-author">{comment.author_email}</strong>
                        <span className="comment-date">{formatDate(comment.created_at)}</span>
                      </div>
                      <p className="comment-content">{comment.content}</p>
                      <div className="comment-actions">
                        <button className="btn btn-sm" onClick={() => handleLikeComment(comment.id)} disabled={liked}>
                          👍 Like {count ? `(${count})` : ''}
                        </button>
                        <button className="btn btn-sm" onClick={() => handleUnlikeComment(comment.id)} disabled={!liked}>
                          👎 Unlike
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
