import React from 'react';
import { useParams } from 'react-router-dom';

const Profile = () => {
  const { userId } = useParams();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900">Profile Page</h1>
      <p className="text-gray-600">User ID: {userId}</p>
      <p className="text-gray-500 mt-4">This page is under construction...</p>
    </div>
  );
};

export default Profile;
