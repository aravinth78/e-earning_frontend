import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI, userAPI } from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const refreshIntervalRef = React.useRef(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      } catch (e) {
        // Invalid stored data, clear it
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  // Periodically refresh user data to catch admin updates
  useEffect(() => {
    // Clear any existing interval first
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
    
    if (!user?.id || !token) return;
    
    refreshIntervalRef.current = setInterval(async () => {
      // Double-check user and token still exist (might have logged out)
      const currentToken = localStorage.getItem('token');
      if (!currentToken || !user?.id) {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
        return;
      }
      
      try {
        const response = await userAPI.getUserById(user.id);
        const freshUser = response.data;
        
        // Check if user data has changed
        const currentUser = JSON.stringify(user);
        const updatedUser = JSON.stringify(freshUser);
        
        if (currentUser !== updatedUser) {
          console.log('🔄 User profile updated from server!');
          console.log('Old college:', user.collegeId, user.collegeDisplayName);
          console.log('New college:', freshUser.collegeId, freshUser.collegeDisplayName);
          
          setUser(freshUser);
          localStorage.setItem('user', JSON.stringify(freshUser));
          
          // Show a subtle notification that profile was updated
          if (freshUser.collegeId !== user.collegeId || 
              freshUser.collegeDisplayName !== user.collegeDisplayName ||
              freshUser.role !== user.role) {
            console.log('⚠️ Important profile changes detected - college or role updated');
          }
        }
      } catch (error) {
        console.error('Failed to refresh user profile', error);
        // If 401 or 403, token might be invalid - don't spam errors
        if (error.response?.status === 401 || error.response?.status === 403) {
          if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
            refreshIntervalRef.current = null;
          }
        }
      }
    }, 15000); // Check every 15 seconds for faster updates
    
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, token]);

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password);
      const { token, user } = response.data;
      
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      return { success: true, user };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Login failed' };
    }
  };

  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);
      const { token, user } = response.data;
      
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      return { success: true, user };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Registration failed' };
    }
  };

  const googleLogin = async (googleData) => {
    try {
      const response = await authAPI.googleLogin(googleData);
      const { token, user } = response.data;
      
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      return { success: true, user };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Google login failed' };
    }
  };

  const logout = () => {
    // Clear refresh interval first
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const refreshUser = async () => {
    if (!user?.id) {
      return null;
    }
    try {
      const response = await userAPI.getUserById(user.id);
      setUser(response.data);
      localStorage.setItem('user', JSON.stringify(response.data));
      return response.data;
    } catch (error) {
      console.error('Failed to refresh user profile', error);
      return null;
    }
  };

  const isAuthenticated = () => {
    return !!token && !!user;
  };

  const hasRole = (roles) => {
    if (!user) return false;
    if (typeof roles === 'string') {
      return user.role === roles;
    }
    return roles.includes(user.role);
  };

  const value = {
    user,
    token,
    login,
    register,
    googleLogin,
    logout,
    refreshUser,
    isAuthenticated,
    hasRole,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
