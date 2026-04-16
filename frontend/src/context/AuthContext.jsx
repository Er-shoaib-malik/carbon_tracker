import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('ecotrack_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authAPI.getMe();
      setUser(res.data.user);
      setIsAuthenticated(true);
    } catch {
      localStorage.removeItem('ecotrack_token');
      localStorage.removeItem('ecotrack_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);

  const register = async (data) => {
    const res = await authAPI.register(data);
    localStorage.setItem('ecotrack_token', res.data.token);
    localStorage.setItem('ecotrack_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    setIsAuthenticated(true);
    toast.success('Welcome to EcoTrack! 🌱');
    return res.data;
  };

  const login = async (data) => {
    const res = await authAPI.login(data);
    localStorage.setItem('ecotrack_token', res.data.token);
    localStorage.setItem('ecotrack_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    setIsAuthenticated(true);
    toast.success(`Welcome back, ${res.data.user.name}! 🌍`);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('ecotrack_token');
    localStorage.removeItem('ecotrack_user');
    setUser(null);
    setIsAuthenticated(false);
    toast.success('Logged out successfully.');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('ecotrack_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, register, login, logout, updateUser, loadUser }}>
      {children}
    </AuthContext.Provider>
  );
};
