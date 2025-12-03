import React, { createContext, useContext, useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { firebaseAuth } from './services/firebase';

import SlideUploader from './components/SlideUploader';
import RemoteController from './components/RemoteController';
import SlideViewer from './components/SlideViewer';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';
import SlugViewer from './components/SlugViewer';
import { LoadingSpinner } from './components/LoadingSpinner';

// Auth Context
interface AuthContextType {
  user: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export const useAuth = () => useContext(AuthContext);

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {!loading ? children : <div className="h-screen bg-black flex items-center justify-center"><LoadingSpinner /></div>}
    </AuthContext.Provider>
  );
};

// Protected Route Wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <AuthProvider>
        <HashRouter>
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            {/* Protected Routes */}
            <Route path="/" element={
                <ProtectedRoute>
                    <Dashboard />
                </ProtectedRoute>
            } />
            
            <Route path="/create" element={
                <ProtectedRoute>
                    <SlideUploader />
                </ProtectedRoute>
            } />
            
            <Route path="/remote/:sessionId" element={
                <ProtectedRoute>
                    <RemoteController />
                </ProtectedRoute>
            } />
            
            <Route path="/view/:sessionId" element={
                <ProtectedRoute>
                    <SlideViewer />
                </ProtectedRoute>
            } />
            
            {/* Slug-based route - must be last before catch all */}
            <Route path="/:slug" element={<SlugViewer />} />
            
            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        </HashRouter>
    </AuthProvider>
  );
};

export default App;