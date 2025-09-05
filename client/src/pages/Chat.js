import React from 'react';
import { useParams } from 'react-router-dom';

const Chat = () => {
  const { chatId } = useParams();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900">Chat</h1>
      <p className="text-gray-600">Chat ID: {chatId}</p>
      <p className="text-gray-500 mt-4">This page is under construction...</p>
    </div>
  );
};

export default Chat;
