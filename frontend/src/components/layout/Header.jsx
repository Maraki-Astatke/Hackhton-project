// src/components/layout/Header.jsx
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import UserMenu from './UserMenu';
import NotificationBell from '../common/NotificationBell';
import ThemeToggle from '../common/ThemeToggle';
import React from 'react';

export default function Header() {
  const { user } = useAuth();

  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-[#0999B3] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">D</span>
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">Devsheper</span>
          </Link>


          {/* Right Side */}
          <div className="flex items-center space-x-4">
            {/* Theme Toggle - Always visible */}
            <ThemeToggle />
            {user ? (
              <>
                {/* Notification Bell */}
                <NotificationBell />
                {/* User Menu */}
                <UserMenu />
              </>
            ) : (
              // Not logged in - show auth buttons
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-gray-700 dark:text-gray-300 hover:text-[#0999B3] dark:hover:text-[#0999B3] font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-[#0999B3] hover:bg-[#087692] text-white px-4 py-2 rounded-lg font-medium"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}