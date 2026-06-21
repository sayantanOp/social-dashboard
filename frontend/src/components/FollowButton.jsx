import React, { useState } from 'react';
import api from '../services/api';

export default function FollowButton({ userId, initialFollowing, onChange }) {
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/users/${userId}/follow`);
      setFollowing(data.following);
      onChange?.(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={toggle} disabled={loading} className={following ? 'btn-secondary' : 'btn-primary'}>
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
