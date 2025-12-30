// src/services/chatService.js
import { io } from 'socket.io-client';

class ChatService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(token) {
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
      console.log('Connected to chat server');
      this.isConnected = true;
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from chat server');
      this.isConnected = false;
    });

    this.socket.on('error', (error) => {
      console.error('Chat error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  joinTeamChat(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join-team-chat', teamId);
    }
  }

  leaveTeamChat(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('leave-team-chat', teamId);
    }
  }

  sendMessage(teamId, message) {
    if (this.socket && this.isConnected) {
      this.socket.emit('send-message', { teamId, message });
    }
  }

  onMessage(callback) {
    if (this.socket) {
      this.socket.on('new-message', callback);
    }
  }

  offMessage(callback) {
    if (this.socket) {
      this.socket.off('new-message', callback);
    }
  }

  offAll() {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }

  onJoinedTeamChat(callback) {
    if (this.socket) {
      this.socket.on('joined-team-chat', callback);
    }
  }

  onError(callback) {
    if (this.socket) {
      this.socket.on('error', callback);
    }
  }

  onTyping(callback) {
    if (this.socket) {
      this.socket.on('user-typing', callback);
    }
  }

  onStopTyping(callback) {
    if (this.socket) {
      this.socket.on('user-stopped-typing', callback);
    }
  }

  emitTyping(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('typing', { teamId });
    }
  }

  emitStopTyping(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('stop-typing', { teamId });
    }
  }

  // Sponsor-team chat methods
  joinSponsorTeamChat(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join-sponsor-team-chat', teamId);
    }
  }

  leaveSponsorTeamChat(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('leave-sponsor-team-chat', teamId);
    }
  }

  sendSponsorTeamMessage(teamId, message) {
    if (this.socket && this.isConnected) {
      this.socket.emit('send-sponsor-team-message', { teamId, message });
    }
  }

  onSponsorTeamMessage(callback) {
    if (this.socket) {
      this.socket.on('new-sponsor-team-message', callback);
    }
  }

  offSponsorTeamMessage(callback) {
    if (this.socket) {
      this.socket.off('new-sponsor-team-message', callback);
    }
  }

  onJoinedSponsorTeamChat(callback) {
    if (this.socket) {
      this.socket.on('joined-sponsor-team-chat', callback);
    }
  }

  onSponsorTeamTyping(callback) {
    if (this.socket) {
      this.socket.on('sponsor-team-user-typing', callback);
    }
  }

  onSponsorTeamStopTyping(callback) {
    if (this.socket) {
      this.socket.on('sponsor-team-user-stopped-typing', callback);
    }
  }

  emitSponsorTeamTyping(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('sponsor-team-typing', { teamId });
    }
  }

  emitSponsorTeamStopTyping(teamId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('sponsor-team-stop-typing', { teamId });
    }
  }
}

export default new ChatService();

