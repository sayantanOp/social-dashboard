import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import Avatar from './Avatar';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { unreadCount } = useSocket();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const handleSearch = async (e) => {
    const val = e.target.value;
    setQuery(val);
    if (!val.trim()) {
      setResults([]);
      return;
    }
    const { data } = await api.get('/users/search', { params: { q: val } });
    setResults(data);
  };

  const goToProfile = (username) => {
    setQuery('');
    setResults([]);
    navigate(`/profile/${username}`);
  };

  if (!user) return null;

  return (
    <header className="sticky top-0 z-40 bg-canvas/90 backdrop-blur border-b border-line">
      <div className="max-w-5xl mx-auto px-5 py-3 flex items-center gap-6">
        <Link to="/" className="font-extrabold text-xl tracking-tight text-indigo shrink-0">
          Pulse
        </Link>

        <div className="relative flex-1 max-w-sm">
          <input
            value={query}
            onChange={handleSearch}
            placeholder="Search people…"
            className="input-field"
          />
          {results.length > 0 && (
            <div className="absolute mt-1 w-full card p-2 z-50">
              {results.map((u) => (
                <button
                  key={u._id}
                  onClick={() => goToProfile(u.username)}
                  className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-lg hover:bg-canvas"
                >
                  <Avatar user={u} size={28} />
                  <span className="text-sm">
                    <span className="font-semibold">{u.name}</span>{' '}
                    <span className="text-muted">@{u.username}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <nav className="flex items-center gap-4 text-sm font-medium ml-auto">
          <Link to="/" className="hover:text-indigo transition-colors">
            Feed
          </Link>
          <Link to="/messages" className="hover:text-indigo transition-colors">
            Messages
          </Link>
          <Link to="/notifications" className="relative hover:text-indigo transition-colors">
            Notifications
            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-coral text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <Link to="/analytics" className="hover:text-indigo transition-colors">
            Analytics
          </Link>
          <Link to={`/profile/${user.username}`} className="flex items-center gap-2">
            <Avatar user={user} size={28} />
          </Link>
          <button onClick={logout} className="btn-secondary !py-1.5 !px-3 text-xs">
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
