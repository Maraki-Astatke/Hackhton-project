// src/pages/OAuthCallback.jsx
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');
    const provider = searchParams.get('provider');
    const isNew = searchParams.get('isNew') === 'true';

    if (error) {
      // OAuth failed, redirect to login with error
      navigate(`/login?error=${encodeURIComponent('OAuth authentication failed. Please try again.')}`);
      return;
    }

    if (token) {
      // Store token
      localStorage.setItem('token', token);
      
      // Refresh user data
      refreshUser().then(() => {
        // Redirect to dashboard
        navigate('/dashboard');
      }).catch(() => {
        navigate('/login?error=Failed to load user data');
      });
    } else {
      // No token received, redirect to login
      navigate('/login?error=Authentication failed. Please try again.');
    }
  }, [searchParams, navigate, refreshUser]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-[#0999B3] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600 text-lg">Completing sign in...</p>
      </div>
    </div>
  );
}

