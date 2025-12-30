// src/contexts/AuthContext.jsx - UPDATED WITH ROLE-BASED UTILITIES
import { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';
import React from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const response = await authAPI.getMe();
        setUser(response.data.user);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { user, token } = response.data;
      
      setUser(user);
      localStorage.setItem('token', token);
      
      return { success: true, user };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);
      const { user, token, needsApproval, message } = response.data;
      
      setUser(user);
      localStorage.setItem('token', token);
      
      return { 
        success: true, 
        user,
        needsApproval: needsApproval || false,
        message: message || 'Registration successful!'
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
  };

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const response = await authAPI.getMe();
        setUser(response.data.user);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  // Role-based helper functions
  const isParticipant = user?.role === 'participant';
  const isOrganizer = user?.role === 'organizer';
  const isJudge = user?.role === 'judge';
  const isMentor = user?.role === 'mentor';
  const isSponsor = user?.role === 'sponsor';
  const isAdmin = user?.role === 'admin';
  
  // Approval status helpers
  const isApprovedOrganizer = isOrganizer && user?.is_approved === true;
  const isPendingOrganizer = isOrganizer && user?.is_approved === false;
  
  // Role-based access control helpers
  const hasRole = (role) => user?.role === role;
  const hasAnyRole = (roles) => roles.includes(user?.role);
  const canAccess = (requiredRole) => {
    if (!requiredRole) return true;
    return user?.role === requiredRole;
  };

  const value = {
    // Basic auth state
    user,
    login,
    register,
    logout,
    refreshUser,
    loading,
    isAuthenticated: !!user,
    
    // Role-based boolean helpers
    isParticipant,
    isOrganizer,
    isJudge,
    isMentor,
    isSponsor,
    isAdmin,
    
    // Approval status helpers
    isApprovedOrganizer,
    isPendingOrganizer,
    
    // Role-based access control
    hasRole,
    hasAnyRole,
    canAccess,
    
    // User role (convenience accessor)
    userRole: user?.role,
    
    // User permissions (you can expand this based on your needs)
    permissions: {
      canCreateHackathon: isApprovedOrganizer,
      canEvaluateProjects: isJudge || isApprovedOrganizer,
      canManageTeams: isApprovedOrganizer,
      canViewAnalytics: isApprovedOrganizer || isSponsor,
      canMentorTeams: isMentor || isApprovedOrganizer,
      canRegisterForHackathons: isParticipant,
      canSubmitProjects: isParticipant,
      canJoinTeams: isParticipant,
      canApproveOrganizers: isAdmin,
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};