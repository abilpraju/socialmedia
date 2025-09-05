# Sample Data Setup

This guide will help you set up sample data for testing the AI Social Media Platform.

## Quick Setup

### 1. Start the Backend Server
```bash
cd server
npm run dev
```

### 2. Seed the Database with Sample Data
In a new terminal, run:
```bash
cd server
npm run seed
```

This will create 5 sample users with the following credentials:

| Name | Email | Password | Username |
|------|-------|----------|----------|
| John Doe | john@example.com | password123 | john_doe |
| Jane Smith | jane@example.com | password123 | jane_smith |
| Alex Johnson | alex@example.com | password123 | alex_ai |
| Sarah Wilson | sarah@example.com | password123 | sarah_dev |
| Mike Brown | mike@example.com | password123 | mike_creator |

### 3. Start the Frontend
```bash
cd client
npm run dev
```

### 4. Test Login
1. Go to `http://localhost:3000/login`
2. Click "Show Sample Login Credentials" to see the test accounts
3. Use any of the sample credentials to log in
4. Or create a new account using the registration form

## Features Available with Sample Data

- **User Profiles**: Each sample user has a complete profile with bio, location, etc.
- **Authentication**: All users can log in and out
- **User Management**: Follow/unfollow other users
- **Posts**: Create and view posts (once you're logged in)
- **Real-time Features**: Socket.IO connections for live updates

## Troubleshooting

### If you get "Database not connected" errors:
1. Make sure MongoDB is running locally, or
2. Set up a MongoDB Atlas connection string in `server/.env`:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ai-social-media
   ```

### If sample data doesn't appear:
1. Check the server console for any errors
2. Verify MongoDB connection
3. Run `npm run seed` again

### If login doesn't work:
1. Make sure the backend server is running
2. Check the browser console for any errors
3. Verify the API endpoints are accessible

## Sample User Details

Each sample user includes:
- **Profile Information**: Name, bio, location
- **Authentication**: Email/password login
- **Social Features**: Can follow other users
- **Content**: Can create posts and interact with content

## Next Steps

After setting up sample data:
1. Test the login functionality
2. Explore user profiles
3. Test post creation and interactions
4. Try the real-time messaging features
5. Test the AI-powered features (content moderation, recommendations)

Happy testing! 🚀
