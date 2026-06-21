import React, { useEffect, useState } from 'react';
import api, { mediaUrl } from '../services/api';
import EngagementChart from '../components/EngagementChart';

function StatCard({ label, value }) {
  return (
    <div className="card p-5">
      <span className="text-xs font-semibold tracking-wide uppercase text-muted">{label}</span>
      <p className="font-extrabold text-3xl mt-2">{value}</p>
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/analytics/me').then(({ data }) => setData(data));
  }, []);

  if (!data) return <div className="text-center py-20 text-muted">Loading…</div>;

  const { summary, postsOverTime, commentsOverTime, topPosts } = data;

  return (
    <div className="max-w-3xl mx-auto px-5 py-8 space-y-6">
      <h1 className="font-extrabold text-xl">Your engagement</h1>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="Posts" value={summary.totalPosts} />
        <StatCard label="Likes received" value={summary.totalLikesReceived} />
        <StatCard label="Comments received" value={summary.totalCommentsReceived} />
        <StatCard label="Followers" value={summary.followerCount} />
        <StatCard label="Following" value={summary.followingCount} />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="card p-5">
          <h2 className="font-semibold text-sm mb-2">Posts published (14 days)</h2>
          <EngagementChart data={postsOverTime} color="#5B5BD6" />
        </div>
        <div className="card p-5">
          <h2 className="font-semibold text-sm mb-2">Comments received (14 days)</h2>
          <EngagementChart data={commentsOverTime} color="#FF6B5B" />
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-sm mb-3">Top posts</h2>
        {topPosts.length === 0 ? (
          <p className="text-sm text-muted">Post something to see your top performers here.</p>
        ) : (
          <div className="space-y-3">
            {topPosts.map((p) => (
              <div key={p._id} className="flex items-center gap-3">
                {p.media?.[0] ? (
                  <img src={mediaUrl(p.media[0])} alt="" className="w-12 h-12 rounded-lg object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-indigo-light" />
                )}
                <p className="text-sm flex-1 truncate">{p.caption || '(no caption)'}</p>
                <span className="text-xs text-muted shrink-0">
                  {p.likeCount} likes · {p.commentCount} comments
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
