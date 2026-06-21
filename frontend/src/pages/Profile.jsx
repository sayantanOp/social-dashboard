import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import Avatar from '../components/Avatar';
import FollowButton from '../components/FollowButton';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { username } = useParams();
  const { user: me, updateUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await api.get(`/users/${username}`);
    setProfile(data);
    setForm({ name: data.name, bio: data.bio || '' });
    const { data: userPosts } = await api.get(`/posts/user/${data.id}`);
    setPosts(userPosts);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  const startMessage = async () => {
    const { data } = await api.post('/messages/conversations/start', { recipientId: profile.id });
    navigate(`/messages?c=${data.conversationId}`);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('bio', form.bio);
    if (avatarFile) formData.append('avatar', avatarFile);

    const { data } = await api.put('/users/me/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    updateUser(data);
    setEditing(false);
    load();
  };

  if (loading || !profile) return <div className="text-center py-20 text-muted">Loading…</div>;

  return (
    <div className="max-w-xl mx-auto px-5 py-8">
      <div className="card p-6 mb-6">
        <div className="flex items-start gap-4">
          <Avatar user={profile} size={72} />
          <div className="flex-1">
            <h1 className="font-extrabold text-xl">{profile.name}</h1>
            <p className="text-muted text-sm">@{profile.username}</p>
            {profile.bio && <p className="text-sm mt-2">{profile.bio}</p>}
            <div className="flex gap-4 mt-3 text-sm">
              <span><strong>{profile.followerCount}</strong> <span className="text-muted">followers</span></span>
              <span><strong>{profile.followingCount}</strong> <span className="text-muted">following</span></span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {profile.isSelf ? (
              <button onClick={() => setEditing((e) => !e)} className="btn-secondary">
                {editing ? 'Cancel' : 'Edit profile'}
              </button>
            ) : (
              <>
                <FollowButton
                  userId={profile.id}
                  initialFollowing={profile.isFollowing}
                  onChange={(d) => setProfile((p) => ({ ...p, isFollowing: d.following, followerCount: d.followerCount }))}
                />
                <button onClick={startMessage} className="btn-secondary">
                  Message
                </button>
              </>
            )}
          </div>
        </div>

        {editing && (
          <form onSubmit={saveProfile} className="mt-5 pt-5 border-t border-line space-y-3">
            <input
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Name"
            />
            <textarea
              className="input-field"
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Bio"
              maxLength={280}
            />
            <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files[0])} className="text-xs text-muted" />
            <button type="submit" className="btn-primary">
              Save changes
            </button>
          </form>
        )}
      </div>

      <div className="space-y-4">
        {posts.length === 0 ? (
          <p className="text-center text-muted py-8">No posts yet.</p>
        ) : (
          posts.map((post) => <PostCard key={post._id} post={{ ...post, author: profile }} />)
        )}
      </div>
    </div>
  );
}
