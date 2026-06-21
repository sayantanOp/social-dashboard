import React from 'react';
import { mediaUrl } from '../services/api';

export default function Avatar({ user, size = 36 }) {
  const initials = (user?.name || '?').charAt(0).toUpperCase();

  if (user?.avatar) {
    return (
      <img
        src={mediaUrl(user.avatar)}
        alt={user.name}
        className="avatar"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className="avatar flex items-center justify-center text-indigo font-bold"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials}
    </div>
  );
}
