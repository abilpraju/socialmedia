import React, { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';

import { verifyToken } from './store/slices/authSlice';
import { setupSocketConnection, setStoreReference as setSocketStoreReference } from './services/socket';
import { setStoreReference as setApiStoreReference } from './services/api';
import { store } from './store/store';

// Layout Components
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicRoute from './components/auth/PublicRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/Profile';
import PostDetail from './pages/PostDetail';
import Messages from './pages/Messages';
import Chat from './pages/Chat';
import Search from './pages/Search';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

// Loading Components
import LoadingSpinner from './components/ui/LoadingSpinner';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, isLoading, user, isVerifying } = useSelector((state) => state.auth);

  useEffect(() => {
    // Set store reference for services
    setSocketStoreReference(store);
    setApiStoreReference(store);
    
    // Only verify token if we have persisted data and are not already authenticated or verifying
    const persistedData = localStorage.getItem('persist:root');
    if (persistedData && !isAuthenticated && !isVerifying) {
      try {
        const parsed = JSON.parse(persistedData);
        const authData = JSON.parse(parsed.auth || '{}');
        
        // Only verify if we have tokens but no user
        if (authData.accessToken && !authData.user) {
          dispatch(verifyToken());
        }
      } catch (error) {
        console.error('Error parsing persisted data:', error);
        // Clear invalid persisted data
        localStorage.removeItem('persist:root');
      }
    }
  }, [dispatch, isAuthenticated, isVerifying]);

  useEffect(() => {
    // Setup socket connection if authenticated
    if (isAuthenticated && user) {
      setupSocketConnection();
    }
  }, [isAuthenticated, user]);

  if (isLoading || isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">
            {isVerifying ? 'Verifying authentication...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="App">
        <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="profile/:userId" element={<Profile />} />
          <Route path="post/:postId" element={<PostDetail />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:chatId" element={<Chat />} />
          <Route path="search" element={<Search />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Catch all route */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
          },
        }}
      />
      </div>
    </ErrorBoundary>
  );
}

export default App;
