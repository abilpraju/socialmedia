const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');

const sampleUsers = [
  {
    username: 'john_doe',
    email: 'john@example.com',
    password: 'password123',
    firstName: 'John',
    lastName: 'Doe',
    bio: 'Software developer passionate about AI and social media',
    location: {
      city: 'San Francisco',
      country: 'USA',
      coordinates: [-122.4194, 37.7749]
    },
    isVerified: true
  },
  {
    username: 'jane_smith',
    email: 'jane@example.com',
    password: 'password123',
    firstName: 'Jane',
    lastName: 'Smith',
    bio: 'UI/UX Designer creating beautiful digital experiences',
    location: {
      city: 'New York',
      country: 'USA',
      coordinates: [-74.0060, 40.7128]
    },
    isVerified: true
  },
  {
    username: 'alex_ai',
    email: 'alex@example.com',
    password: 'password123',
    firstName: 'Alex',
    lastName: 'Johnson',
    bio: 'AI Researcher exploring the future of technology',
    location: {
      city: 'Seattle',
      country: 'USA',
      coordinates: [-122.3321, 47.6062]
    },
    isVerified: true
  },
  {
    username: 'sarah_dev',
    email: 'sarah@example.com',
    password: 'password123',
    firstName: 'Sarah',
    lastName: 'Wilson',
    bio: 'Full-stack developer and tech enthusiast',
    location: {
      city: 'Austin',
      country: 'USA',
      coordinates: [-97.7431, 30.2672]
    },
    isVerified: false
  },
  {
    username: 'mike_creator',
    email: 'mike@example.com',
    password: 'password123',
    firstName: 'Mike',
    lastName: 'Brown',
    bio: 'Content creator and digital marketer',
    location: {
      city: 'Los Angeles',
      country: 'USA',
      coordinates: [-118.2437, 34.0522]
    },
    isVerified: true
  }
];

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-social-media');
    console.log('Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Hash passwords and create users
    const hashedUsers = await Promise.all(
      sampleUsers.map(async (user) => {
        const hashedPassword = await bcrypt.hash(user.password, 12);
        return {
          ...user,
          password: hashedPassword
        };
      })
    );

    // Insert sample users
    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`Created ${createdUsers.length} sample users`);

    // Display login credentials
    console.log('\n=== SAMPLE LOGIN CREDENTIALS ===');
    sampleUsers.forEach(user => {
      console.log(`Email: ${user.email} | Password: ${user.password} | Username: ${user.username}`);
    });
    console.log('================================\n');

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seeder
seedDatabase();
