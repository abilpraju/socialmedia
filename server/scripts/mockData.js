// Mock data for testing without MongoDB
const mockUsers = [
  {
    _id: '1',
    username: 'john_doe',
    email: 'john@example.com',
    password: '$2a$12$2GlDGXempe0jOwkiwONUeuiPAJ8wUmOAhUpaJtXVoptbgk6OfuIgy', // password123
    firstName: 'John',
    lastName: 'Doe',
    bio: 'Software developer passionate about AI and social media',
    isActive: true,
    isVerified: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: '2',
    username: 'jane_smith',
    email: 'jane@example.com',
    password: '$2a$12$2GlDGXempe0jOwkiwONUeuiPAJ8wUmOAhUpaJtXVoptbgk6OfuIgy', // password123
    firstName: 'Jane',
    lastName: 'Smith',
    bio: 'UI/UX Designer creating beautiful digital experiences',
    isActive: true,
    isVerified: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: '3',
    username: 'alex_ai',
    email: 'alex@example.com',
    password: '$2a$12$2GlDGXempe0jOwkiwONUeuiPAJ8wUmOAhUpaJtXVoptbgk6OfuIgy', // password123
    firstName: 'Alex',
    lastName: 'Johnson',
    bio: 'AI Researcher exploring the future of technology',
    isActive: true,
    isVerified: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

// Mock database functions
const mockDB = {
  users: [...mockUsers],
  
  findOne: async (query) => {
    const user = mockDB.users.find(u => {
      if (query.email) return u.email === query.email;
      if (query._id) return u._id === query._id;
      if (query.username) return u.username === query.username;
      return false;
    });
    return user || null;
  },
  
  findById: async (id) => {
    return mockDB.users.find(u => u._id === id) || null;
  },
  
  create: async (userData) => {
    const newUser = {
      ...userData,
      _id: (mockDB.users.length + 1).toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    mockDB.users.push(newUser);
    return newUser;
  },
  
  findByIdAndUpdate: async (id, update) => {
    const userIndex = mockDB.users.findIndex(u => u._id === id);
    if (userIndex !== -1) {
      mockDB.users[userIndex] = { ...mockDB.users[userIndex], ...update };
      return mockDB.users[userIndex];
    }
    return null;
  }
};

module.exports = mockDB;
