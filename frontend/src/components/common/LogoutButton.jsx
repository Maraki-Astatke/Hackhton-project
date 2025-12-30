// src/components/common/LogoutButton.jsx
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import React from 'react';

export default function LogoutButton() {
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    // Small delay for better UX
    setTimeout(() => {
      logout();
    }, 500);
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isLoggingOut}
      className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors disabled:opacity-50"
    >
      {isLoggingOut ? (
        <>
          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
          <span>Logging out...</span>
        </>
      ) : (
        <>
          <span>🚪</span>
          <span>Logout</span>
        </>
      )}
    </button>
  );
}