# AI Social Media Platform

A modern social media platform built with the MERN stack (MongoDB, Express.js, React, Node.js) featuring integrated AI capabilities for engagement, moderation, and personalization.

## 🚀 Features

### Core Social Media Features
- **User Authentication & Profiles**: JWT-based auth with profile management
- **Posts & Interactions**: Create, like, comment, share, and save posts
- **Newsfeed**: Infinite scroll with personalized content
- **Friends/Followers System**: Follow/unfollow users with suggestions
- **Real-time Messaging**: Socket.IO powered chat system
- **Media Sharing**: Image and video uploads via Cloudinary

### AI-Powered Features
- **AI Feed Personalization**: Content-based and collaborative filtering
- **AI Content Moderation**: Auto-detect offensive/harmful content
- **AI Chatbot Assistant**: Personal AI assistant powered by OpenAI
- **AI Auto Captions & Tags**: Automatic caption and hashtag generation
- **AI Sentiment Analysis**: Analyze comments and reactions
- **Smart Recommendations**: AI-powered user and content suggestions

## 🛠 Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** authentication with refresh tokens
- **Socket.IO** for real-time communication
- **Cloudinary** for media storage
- **OpenAI API** for AI features
- **Multer** for file uploads

### Frontend
- **React 18** with functional components and hooks
- **Redux Toolkit** for state management
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Socket.IO Client** for real-time features
- **React Hook Form** for form handling
- **React Query** for data fetching

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud)
- Cloudinary account
- OpenAI API key

### Backend Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp env.example .env
```

4. Configure environment variables in `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/ai-social-media
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
JWT_EXPIRE=7d
JWT_REFRESH_EXPIRE=30d
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
OPENAI_API_KEY=your-openai-api-key
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

5. Start the server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to the client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

5. Start the development server:
```bash
npm start
```

### Full Stack Setup

From the root directory, install all dependencies and start both servers:

```bash
npm run install-all
npm run dev
```

## 🚀 Deployment

### Backend Deployment (Render/Heroku)

1. **Prepare for production**:
   - Set `NODE_ENV=production` in environment variables
   - Update `CLIENT_URL` to your frontend domain
   - Ensure MongoDB Atlas connection string is configured

2. **Deploy to Render**:
   - Connect your GitHub repository
   - Set build command: `cd server && npm install`
   - Set start command: `cd server && npm start`
   - Add environment variables

3. **Deploy to Heroku**:
   ```bash
   heroku create your-app-name
   heroku config:set NODE_ENV=production
   heroku config:set MONGODB_URI=your-mongodb-atlas-uri
   # Add other environment variables
   git push heroku main
   ```

### Frontend Deployment (Vercel)

1. **Prepare for production**:
   - Update `REACT_APP_API_URL` to your backend URL
   - Update `REACT_APP_SOCKET_URL` to your backend URL

2. **Deploy to Vercel**:
   - Connect your GitHub repository
   - Set build command: `cd client && npm run build`
   - Set output directory: `client/build`
   - Add environment variables

3. **Deploy to Netlify**:
   - Connect your GitHub repository
   - Set build command: `cd client && npm run build`
   - Set publish directory: `client/build`
   - Add environment variables

## 📁 Project Structure

```
ai-social-media-platform/
├── server/                 # Backend API
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API routes
│   ├── middleware/        # Custom middleware
│   ├── socket/            # Socket.IO handlers
│   └── index.js           # Server entry point
├── client/                # Frontend React app
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── store/         # Redux store
│   │   ├── services/      # API services
│   │   └── App.js         # Main app component
│   └── public/            # Static assets
├── package.json           # Root package.json
└── README.md             # This file
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/:userId` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/:userId/follow` - Follow user
- `DELETE /api/users/:userId/follow` - Unfollow user
- `GET /api/users/search` - Search users

### Posts
- `POST /api/posts` - Create post
- `GET /api/posts/feed` - Get newsfeed
- `GET /api/posts/:postId` - Get single post
- `POST /api/posts/:postId/like` - Like/unlike post
- `POST /api/posts/:postId/share` - Share post
- `POST /api/posts/:postId/save` - Save/unsave post

### AI Features
- `POST /api/ai/moderate` - Content moderation
- `POST /api/ai/generate-content` - Generate captions/hashtags
- `POST /api/ai/sentiment` - Sentiment analysis
- `POST /api/ai/chatbot` - AI chatbot
- `GET /api/ai/personalized-feed` - Personalized feed

## 🤖 AI Features Details

### Content Moderation
- Uses OpenAI's moderation API
- Automatically flags inappropriate content
- Supports text and image moderation
- Configurable sensitivity levels

### Personalization
- Content-based filtering using user preferences
- Collaborative filtering based on similar users
- Real-time feed optimization
- User behavior analysis

### AI Assistant
- OpenAI GPT integration
- Context-aware responses
- Platform-specific help and suggestions
- Natural language processing

## 🔒 Security Features

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting on API endpoints
- CORS configuration
- Input validation and sanitization
- File upload security
- SQL injection prevention

## 📱 Mobile Responsiveness

- Mobile-first design approach
- Responsive grid layouts
- Touch-friendly interactions
- Optimized for all screen sizes
- Progressive Web App (PWA) ready

## 🧪 Testing

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test

# E2E tests
npm run test:e2e
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- OpenAI for AI capabilities
- Cloudinary for media storage
- MongoDB for database
- React and Node.js communities
- All open-source contributors

## 📞 Support

For support, email support@aisocial.com or create an issue in the GitHub repository.

---

Built with ❤️ using the MERN stack and AI technologies.
