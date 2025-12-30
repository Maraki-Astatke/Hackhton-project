// src/contexts/NotificationContext.jsx
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { notificationAPI } from '../services/api';
import { io } from 'socket.io-client';
import React from 'react';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const lastNotificationIdRef = useRef(null);
  const socketRef = useRef(null);

  const loadNotifications = useCallback(async (silent = false) => {
    if (!user) {
      console.log('No user, skipping notification load');
      return;
    }

    try {
      if (!silent) {
        setLoading(true);
      }
      
      console.log('Loading notifications for user:', user.id);
      const response = await notificationAPI.getAll({ limit: 50 });
      const newNotifications = response.data.notifications || [];
      const newUnreadCount = response.data.unread_count || 0;
      
      console.log('Notifications loaded:', {
        count: newNotifications.length,
        unreadCount: newUnreadCount,
        latestId: newNotifications.length > 0 ? newNotifications[0].id : null
      });
      
      // Check for new notifications
      if (lastNotificationIdRef.current && newNotifications.length > 0) {
        const latestId = newNotifications[0].id;
        if (latestId !== lastNotificationIdRef.current) {
          // New notification detected
          const newOnes = newNotifications.filter(n => n.id > lastNotificationIdRef.current);
          if (newOnes.length > 0) {
            console.log('New notifications detected:', newOnes.length);
            // Update state with new notifications
            setNotifications(prev => {
              const existingIds = new Set(prev.map(n => n.id));
              const uniqueNew = newOnes.filter(n => !existingIds.has(n.id));
              return [...uniqueNew, ...prev];
            });
            const newUnreadCount = newOnes.filter(n => !n.is_read).length;
            setUnreadCount(prev => prev + newUnreadCount);
          }
        }
      } else {
        // First load or no previous notifications
        setNotifications(newNotifications);
        setUnreadCount(newUnreadCount);
      }
      
      // Update last notification ID
      if (newNotifications.length > 0) {
        lastNotificationIdRef.current = newNotifications[0].id;
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [user]);

  const loadUnreadCount = useCallback(async () => {
    if (!user) return;

    try {
      const response = await notificationAPI.getUnreadCount();
      setUnreadCount(response.data.unread_count || 0);
    } catch (error) {
      console.error('Failed to load unread count:', error);
    }
  }, [user]);

  const markAsRead = useCallback(async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    try {
      await notificationAPI.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      // Update unread count if notification was unread
      const notification = notifications.find(n => n.id === id);
      if (notification && !notification.is_read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  }, [notifications]);

  const addNotification = useCallback((notification) => {
    setNotifications(prev => {
      // Check if notification already exists
      if (prev.some(n => n.id === notification.id)) {
        return prev;
      }
      return [notification, ...prev];
    });
    if (!notification.is_read) {
      setUnreadCount(prev => prev + 1);
    }
  }, []);

  // Initialize notifications - load on mount
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      lastNotificationIdRef.current = null;
      // Disconnect socket if user logs out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Initial load
    loadNotifications();

    // Set up Socket.io connection for real-time notifications
    const token = localStorage.getItem('token');
    if (token && !socketRef.current) {
      try {
        socketRef.current = io('http://localhost:3004', {
          auth: {
            token: token
          },
          transports: ['websocket', 'polling']
        });

        socketRef.current.on('connect', () => {
          console.log('✅ Connected to notification server via Socket.io for user:', user.id);
          // User is automatically joined to user-${userId} room by the backend
        });

        socketRef.current.on('disconnect', () => {
          console.log('❌ Disconnected from notification server');
        });

        socketRef.current.on('new-notification', (notification) => {
          console.log('🔔 Received new notification via Socket.io:', notification);
          addNotification(notification);
        });

        socketRef.current.on('error', (error) => {
          console.error('Socket.io notification error:', error);
        });
      } catch (error) {
        console.warn('Failed to connect to Socket.io for notifications:', error);
        // Continue with polling if Socket.io fails
      }
    }

    return () => {
      // Cleanup: disconnect socket when component unmounts or user changes
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [user, loadNotifications, addNotification]);

  // Poll for new notifications every 5 seconds (REST API polling)
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      // Silent refresh - don't show loading state
      loadNotifications(true);
    }, 5000); // Poll every 5 seconds for near real-time experience

    return () => clearInterval(interval);
  }, [user, loadNotifications]);

  // Also refresh unread count periodically (less frequently)
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      loadUnreadCount();
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [user, loadUnreadCount]);

  const value = {
    notifications,
    unreadCount,
    loading,
    loadNotifications,
    loadUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    addNotification
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

