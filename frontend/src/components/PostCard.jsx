import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mediaUrl } from '../services/api';
import Avatar from './Avatar';

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  const units = [
    ['y', 31536000],
    ['mo', 2592000],
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
  ];
  for (const [label, secs] of units) {
    const val = Math.floor(seconds / secs);
    if (val >= 1) return `${val}${label} ago`;
  }
  return 'just now';
}

export default function PostCard({ post }) {
  const [liked, setLiked] = useState(post.likedByMe);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [commentCount, setCommentCount] = useState(post.commentCount);

  const toggleLike = async () => {
    setLiked((l) => !l);
    setLikeCount((c) => c + (liked ? -1 : 1));
    try {
      const { data } = await api.post(`/posts/${post._id}/like`);
      setLiked(data.liked);
      setLikeCount(data.likeCount);
    } catch {
      setLiked((l) => !l);
      setLikeCount((c) => c + (liked ? 1 : -1));
    }
  };

  const openComments = async () => {
    setShowComments((s) => !s);
    if (!comments) {
      const { data } = await api.get(`/posts/${post._id}/comments`);
      setComments(data);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const { data } = await api.post(`/posts/${post._id}/comments`, { text: commentText });
    setComments((c) => [...(c || []), data]);
    setCommentCount((c) => c + 1);
    setCommentText('');
  };

  return (
    <article className="card p-4">
      <div className="flex items-center gap-3 mb-3">
        <Avatar user={post.author} size={36} />
        <div>
          <Link to={`/profile/${post.author.username}`} className="font-semibold text-sm hover:text-indigo">
            {post.author.name}
          </Link>
          <p className="text-xs text-muted">
            @{post.author.username} · {timeAgo(post.createdAt)}
          </p>
        </div>
      </div>

      {post.caption && <p className="text-sm mb-3 whitespace-pre-wrap">{post.caption}</p>}

      {post.media?.length > 0 && (
        <div className={`grid gap-1 mb-3 rounded-xl overflow-hidden ${post.media.length > 1 ? 'grid-cols-2' : ''}`}>
          {post.media.map((m, i) => (
            <img key={i} src={mediaUrl(m)} alt="" className="w-full max-h-96 object-cover" />
          ))}
        </div>
      )}

      <div className="flex items-center gap-5 pt-1">
        <button
          onClick={toggleLike}
          className={`btn-ghost ${liked ? '!text-coral' : ''}`}
          aria-label="Like"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
          </svg>
          {likeCount}
        </button>
        <button onClick={openComments} className="btn-ghost">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          {commentCount}
        </button>
      </div>

      {showComments && (
        <div className="mt-3 pt-3 border-t border-line space-y-3">
          {comments === null ? (
            <p className="text-xs text-muted">Loading comments…</p>
          ) : (
            comments.map((c) => (
              <div key={c._id} className="flex gap-2 text-sm">
                <Avatar user={c.author} size={24} />
                <p>
                  <span className="font-semibold">{c.author.name}</span>{' '}
                  <span className="text-ink/90">{c.text}</span>
                </p>
              </div>
            ))
          )}
          <form onSubmit={submitComment} className="flex gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment…"
              className="input-field !py-1.5"
            />
            <button type="submit" className="btn-primary !py-1.5 !px-3 text-xs">
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
