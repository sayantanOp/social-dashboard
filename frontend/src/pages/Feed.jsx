import React, { useEffect, useState } from 'react';
import api from '../services/api';
import CreatePostForm from '../components/CreatePostForm';
import PostCard from '../components/PostCard';

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const loadPage = async (pageNum) => {
    const { data } = await api.get('/posts/feed', { params: { page: pageNum, limit: 10 } });
    setHasMore(data.posts.length === 10);
    return data.posts;
  };

  useEffect(() => {
    loadPage(1)
      .then(setPosts)
      .finally(() => setLoading(false));
  }, []);

  const loadMore = async () => {
    const next = page + 1;
    const more = await loadPage(next);
    setPosts((p) => [...p, ...more]);
    setPage(next);
  };

  return (
    <div className="max-w-xl mx-auto px-5 py-8">
      <CreatePostForm onCreated={(post) => setPosts((p) => [post, ...p])} />

      {loading ? (
        <p className="text-center text-muted py-12">Loading your feed…</p>
      ) : posts.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-semibold mb-1">Your feed is quiet.</p>
          <p className="text-sm text-muted">Follow people (search above) or post something yourself.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      )}

      {hasMore && !loading && posts.length > 0 && (
        <div className="text-center mt-6">
          <button onClick={loadMore} className="btn-secondary">
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
