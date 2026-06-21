import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Avatar from '../components/Avatar';
import { useSocket } from '../context/SocketContext';

const verbs = {
  like: 'liked your post',
  comment: 'commented on your post',
  follow: 'started following you',
  message: 'sent you a message',
};

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  const units = [['d', 86400], ['h', 3600], ['m', 60]];
  for (const [label, secs] of units) {
    const val = Math.floor(seconds / secs);
    if (val >= 1) return `${val}${label} ago`;
  }
  return 'just now';
}

export default function Notifications() {
  const { socket, clearUnread } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await api.get('/notifications');
    setNotifications(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
    api.put('/notifications/mark-read').then(() => clearUnread());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNotification = (n) => setNotifications((list) => [n, ...list]);
    socket.on('notification', onNotification);
    return () => socket.off('notification', onNotification);
  }, [socket]);

  return (
    <div className="max-w-xl mx-auto px-5 py-8">
      <h1 className="font-extrabold text-xl mb-5">Notifications</h1>

      {loading ? (
        <p className="text-center text-muted py-12">Loading…</p>
      ) : notifications.length === 0 ? (
        <p className="text-center text-muted py-12">No notifications yet.</p>
      ) : (
        <div className="card divide-y divide-line">
          {notifications.map((n) => (
            <Link
              key={n._id}
              to={`/profile/${n.sender.username}`}
              className="flex items-center gap-3 p-4 hover:bg-canvas transition-colors"
            >
              <Avatar user={n.sender} size={36} />
              <p className="text-sm flex-1">
                <span className="font-semibold">{n.sender.name}</span>{' '}
                <span className="text-ink/80">{verbs[n.type] || n.type}</span>
                {n.text ? <span className="text-muted"> — "{n.text}"</span> : null}
              </p>
              <span className="text-xs text-muted shrink-0">{timeAgo(n.createdAt)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
