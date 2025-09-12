import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from 'sonner';
import './App.css';

// Components
import AuthScreen from './components/AuthScreen';
import HomeScreen from './components/HomeScreen';
import ChatScreen from './components/ChatScreen';
import ProfileScreen from './components/ProfileScreen';
import StoriesScreen from './components/StoriesScreen';
import VideoCallScreen from './components/VideoCallScreen';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';
import { ChatProvider } from './context/ChatContext';
import { ThemeProvider } from './context/ThemeContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Set up axios defaults
axios.defaults.baseURL = API;

// Add token to requests
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-emerald-50 to-teal-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden" style={{background: 'var(--color-primary)'}}>
      <Routes>
        <Route 
          path="/" 
          element={user ? <Navigate to="/home" replace /> : <AuthScreen />} 
        />
        <Route 
          path="/home" 
          element={user ? <HomeScreen /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="/chat/:chatId" 
          element={user ? <ChatScreen /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="/stories" 
          element={user ? <StoriesScreen /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="/profile" 
          element={user ? <ProfileScreen /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="/video-call/:channelName" 
          element={user ? <VideoCallScreen /> : <Navigate to="/" replace />} 
        />
      </Routes>
      <Toaster 
        position="top-center" 
        expand={false}
        richColors 
        closeButton
        toastOptions={{
          style: {
            fontSize: '14px',
            background: 'var(--color-elevated)',
            color: 'var(--color-textPrimary)',
            border: '1px solid var(--color-border)',
          },
        }}
      />
    </div>
  );
}

function App() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    // PWA Install prompt
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User response to the install prompt: ${outcome}`);
      setDeferredPrompt(null);
    }
  };

  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <ChatProvider>
            <AppContent />
            
            {/* PWA Install Banner */}
            {deferredPrompt && (
              <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-80">
                <div className="card-primary p-4">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{background: 'var(--color-gradient)'}}>
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium" style={{color: 'var(--color-textPrimary)'}}>Install ChatApp</p>
                      <p className="text-xs" style={{color: 'var(--color-textMuted)'}}>Get the full app experience</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setDeferredPrompt(null)}
                        className="text-xs hover:opacity-70 transition-opacity"
                        style={{color: 'var(--color-textMuted)'}}
                      >
                        Later
                      </button>
                      <button
                        onClick={handleInstallClick}
                        className="btn-primary text-xs px-3 py-1 rounded-md"
                      >
                        Install
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </ChatProvider>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;