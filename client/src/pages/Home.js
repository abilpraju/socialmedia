import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getFeed, clearFeed, setPage } from '../store/slices/postSlice';
import PostCard from '../components/posts/PostCard';
import CreatePost from '../components/posts/CreatePost';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import InfiniteScroll from 'react-infinite-scroll-component';

const Home = () => {
  const dispatch = useDispatch();
  const { feed, isLoading, hasMore, page } = useSelector((state) => state.posts);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    // Clear existing feed and load fresh data
    dispatch(clearFeed());
    dispatch(setPage(1));
    dispatch(getFeed({ page: 1, limit: 10 })).finally(() => {
      setIsInitialLoad(false);
    });
  }, [dispatch]);

  const loadMore = () => {
    if (!isLoading && hasMore) {
      const nextPage = page + 1;
      dispatch(setPage(nextPage));
      dispatch(getFeed({ page: nextPage, limit: 10 }));
    }
  };

  if (isInitialLoad) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Create Post */}
      <div className="mb-6">
        <CreatePost />
      </div>

      {/* Feed */}
      <InfiniteScroll
        dataLength={feed.length}
        next={loadMore}
        hasMore={hasMore}
        loader={
          <div className="flex justify-center py-4">
            <LoadingSpinner size="md" />
          </div>
        }
        endMessage={
          <div className="text-center py-8 text-gray-500">
            <p>You've reached the end of your feed!</p>
          </div>
        }
        className="space-y-6"
      >
        {feed.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}
      </InfiniteScroll>

      {feed.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No posts yet</h3>
          <p className="text-gray-500">Follow some users or create your first post to get started!</p>
        </div>
      )}
    </div>
  );
};

export default Home;
