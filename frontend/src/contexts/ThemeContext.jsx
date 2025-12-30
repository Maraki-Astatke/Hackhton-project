// src/contexts/ThemeContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import React from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  // Get initial theme from localStorage or default to 'light'
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme');
      return savedTheme || 'light';
    }
    return 'light';
  });

  // Apply theme to document root when theme changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const root = document.documentElement;
    const body = document.body;
    
    // Apply or remove dark class based on theme
    if (theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
    } else {
      // Explicitly remove dark class for light mode - force white backgrounds
      root.classList.remove('dark');
      body.classList.remove('dark');
      
      // Force light mode styles
      root.style.colorScheme = 'light';
      body.style.backgroundColor = '#f9fafb';
      root.style.backgroundColor = '#ffffff';
    }
    
    // Save to localStorage
    localStorage.setItem('theme', theme);
    
    // Debug log
    console.log('Theme changed to:', theme, 'Dark class present:', root.classList.contains('dark'));
  }, [theme]);

  // Apply theme immediately on mount (synchronously before React renders)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const root = document.documentElement;
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    // Apply theme immediately
    if (savedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prevTheme) => {
      const newTheme = prevTheme === 'light' ? 'dark' : 'light';
      
      // Immediately apply the theme change
      if (typeof window !== 'undefined') {
        const root = document.documentElement;
        const body = document.body;
        
        if (newTheme === 'light') {
          // Force light mode - remove dark class and apply white backgrounds
          root.classList.remove('dark');
          body.classList.remove('dark');
          root.style.colorScheme = 'light';
          root.style.backgroundColor = '#ffffff';
          body.style.backgroundColor = '#f9fafb';
        } else {
          // Apply dark mode
          root.classList.add('dark');
          body.classList.add('dark');
          root.style.colorScheme = 'dark';
          root.style.backgroundColor = '#111827';
          body.style.backgroundColor = '#111827';
        }
      }
      
      return newTheme;
    });
  };

  const value = {
    theme,
    toggleTheme,
    isDark: theme === 'dark',
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

