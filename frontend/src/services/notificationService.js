// src/services/notificationService.js
// This service is now optional - notifications work via REST API polling
// Socket.io is not required for notifications to work

class NotificationService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.useSocketIO = false; // Disabled by default - use REST API polling instead
  }

  connect(token) {
    // Socket.io is disabled - notifications work via REST API polling
    // This method is kept for backward compatibility but does nothing
    if (this.useSocketIO) {
      // Only connect if explicitly enabled
      try {
        const { io } = require('socket.io-client');
        if (this.socket && this.isConnected) {
          return;
        }

        this.socket = io('http://localhost:3004', {
          auth: {
            token: token
          },
          transports: ['websocket', 'polling']
        });

        this.socket.on('connect', () => {
          console.log('Connected to notification server');
          this.isConnected = true;
        });

        this.socket.on('disconnect', () => {
          console.log('Disconnected from notification server');
          this.isConnected = false;
        });

        this.socket.on('error', (error) => {
          console.error('Notification error:', error);
        });
      } catch (error) {
        console.warn('Socket.io not available, using REST API polling instead');
      }
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  onNotification(callback) {
    if (this.socket && this.isConnected) {
      this.socket.on('new-notification', callback);
    }
  }

  offNotification(callback) {
    if (this.socket) {
      this.socket.off('new-notification', callback);
    }
  }

  offAll() {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }
}

export default new NotificationService();

