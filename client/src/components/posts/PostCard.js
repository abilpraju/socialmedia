import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { likePost, sharePost, savePost } from '../../store/slices/postSlice';
import { 
  HeartIcon, 
  ChatBubbleLeftIcon, 
  ShareIcon, 
  BookmarkIcon,
  EllipsisHorizontalIcon,
  UserCircleIcon
} from '@heroicons/react/24/outline';
import { 
  HeartIcon as HeartIconSolid,
  BookmarkIcon as BookmarkIconSolid
} from '@heroicons/react/24/solid';

const PostCard = ({ post }) => {
  const dispatch = useDispatch();
  const [isLiking, setIsLiking] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);
    try {
      await dispatch(likePost(post._id)).unwrap();
    } catch (error) {
      console.error('Failed to like post:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = async () => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      await dispatch(sharePost(post._id)).unwrap();
    } catch (error) {
      console.error('Failed to share post:', error);
    } finally {
      setIsSharing(false);
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await dispatch(savePost(post._id)).unwrap();
    } catch (error) {
      console.error('Failed to save post:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const postDate = new Date(date);
    const diffInSeconds = Math.floor((now - postDate) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return postDate.toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          {post.author?.profilePicture ? (
            <img
              src={post.author.profilePicture}
              alt={post.author.username}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <UserCircleIcon className="h-10 w-10 text-gray-400" />
          )}
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              {post.author?.firstName} {post.author?.lastName}
            </h3>
            <p className="text-xs text-gray-500">@{post.author?.username}</p>
          </div>
        </div>
        
        <button className="p-1 text-gray-400 hover:text-gray-600">
          <EllipsisHorizontalIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Content */}
      <div className="mb-4">
        <p className="text-gray-900 whitespace-pre-wrap">{post.content}</p>
        
        {/* Images */}
        {post.images && post.images.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-2">
            {post.images.map((image, index) => (
              <img
                key={index}
                src={image.url}
                alt={image.caption || 'Post image'}
                className="w-full h-64 object-cover rounded-lg"
              />
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        <div className="flex items-center space-x-6">
          <button
            onClick={handleLike}
            disabled={isLiking}
            className={`flex items-center space-x-2 ${
              post.isLiked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'
            } transition-colors`}
          >
            {post.isLiked ? (
              <HeartIconSolid className="h-5 w-5" />
            ) : (
              <HeartIcon className="h-5 w-5" />
            )}
            <span className="text-sm">{post.engagement?.totalLikes || 0}</span>
          </button>

          <button className="flex items-center space-x-2 text-gray-500 hover:text-blue-500 transition-colors">
            <ChatBubbleLeftIcon className="h-5 w-5" />
            <span className="text-sm">{post.engagement?.totalComments || 0}</span>
          </button>

          <button
            onClick={handleShare}
            disabled={isSharing}
            className="flex items-center space-x-2 text-gray-500 hover:text-green-500 transition-colors"
          >
            <ShareIcon className="h-5 w-5" />
            <span className="text-sm">{post.engagement?.totalShares || 0}</span>
          </button>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`${
            post.isSaved ? 'text-yellow-500' : 'text-gray-500 hover:text-yellow-500'
          } transition-colors`}
        >
          {post.isSaved ? (
            <BookmarkIconSolid className="h-5 w-5" />
          ) : (
            <BookmarkIcon className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Timestamp */}
      <div className="mt-2">
        <p className="text-xs text-gray-500">{formatTimeAgo(post.createdAt)}</p>
      </div>
    </div>
  );
};

export default PostCard;
