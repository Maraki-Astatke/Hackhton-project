// src/components/layout/AuthHeader.jsx
import { Link } from 'react-router-dom';
import ThemeToggle from '../common/ThemeToggle';
import React from 'react';

export default function AuthHeader() {
  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-700 fixed top-0 left-0 right-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo - Devsheper */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-[#0999B3] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">D</span>
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">Devsheper</span>
          </Link>

          {/* Right Side - Theme Toggle */}
          <div className="flex items-center">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}

