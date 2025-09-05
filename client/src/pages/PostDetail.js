import React from 'react';
import { useParams } from 'react-router-dom';

const PostDetail = () => {
  const { postId } = useParams();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900">Post Detail</h1>
      <p className="text-gray-600">Post ID: {postId}</p>
      <p className="text-gray-500 mt-4">This page is under construction...</p>
    </div>
  );
};

export default PostDetail;
