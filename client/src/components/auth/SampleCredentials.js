import React, { useState } from 'react';

const SampleCredentials = () => {
  const [showCredentials, setShowCredentials] = useState(false);

  const sampleUsers = [
    { email: 'john@example.com', password: 'password123', name: 'John Doe' },
    { email: 'jane@example.com', password: 'password123', name: 'Jane Smith' },
    { email: 'alex@example.com', password: 'password123', name: 'Alex Johnson' },
    { email: 'sarah@example.com', password: 'password123', name: 'Sarah Wilson' },
    { email: 'mike@example.com', password: 'password123', name: 'Mike Brown' }
  ];

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  if (!showCredentials) {
    return (
      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <button
          onClick={() => setShowCredentials(true)}
          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          📋 Show Sample Login Credentials
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-medium text-blue-900">Sample Login Credentials</h3>
        <button
          onClick={() => setShowCredentials(false)}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          ✕ Hide
        </button>
      </div>
      <div className="space-y-2">
        {sampleUsers.map((user, index) => (
          <div key={index} className="bg-white p-3 rounded border text-sm">
            <div className="font-medium text-gray-900">{user.name}</div>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-gray-600">Email:</span>
              <code className="bg-gray-100 px-2 py-1 rounded text-xs">{user.email}</code>
              <button
                onClick={() => copyToClipboard(user.email)}
                className="text-blue-600 hover:text-blue-800 text-xs"
                title="Copy email"
              >
                📋
              </button>
            </div>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-gray-600">Password:</span>
              <code className="bg-gray-100 px-2 py-1 rounded text-xs">{user.password}</code>
              <button
                onClick={() => copyToClipboard(user.password)}
                className="text-blue-600 hover:text-blue-800 text-xs"
                title="Copy password"
              >
                📋
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-blue-700 mt-2">
        💡 Click the 📋 icon to copy credentials to clipboard
      </p>
    </div>
  );
};

export default SampleCredentials;
