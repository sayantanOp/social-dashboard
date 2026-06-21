import React, { useState } from 'react';
import api from '../services/api';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';

export default function CreatePostForm({ onCreated }) {
  const { user } = useAuth();
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [posting, setPosting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!caption.trim() && files.length === 0) return;
    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('caption', caption);
      files.forEach((f) => formData.append('media', f));

      const { data } = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onCreated(data);
      setCaption('');
      setFiles([]);
      e.target.reset?.();
    } finally {
      setPosting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card p-4 mb-5">
      <div className="flex gap-3">
        <Avatar user={user} size={36} />
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="What's on your mind?"
          rows={2}
          className="input-field resize-none flex-1"
        />
      </div>
      <div className="flex items-center justify-between mt-3">
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files).slice(0, 4))}
          className="text-xs text-muted"
        />
        <button type="submit" disabled={posting} className="btn-primary">
          {posting ? 'Posting…' : 'Post'}
        </button>
      </div>
      {files.length > 0 && <p className="text-xs text-muted mt-2">{files.length} image(s) selected</p>}
    </form>
  );
}
