// src/components/SponsorTeamChat.jsx
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { chatAPI } from '../services/api';
import chatService from '../services/chatService';
import React from 'react';
import {
  MainContainer,
  ChatContainer,
  MessageList,
  Message,
  MessageInput,
  TypingIndicator,
  Avatar
} from '@chatscope/chat-ui-kit-react';
import '@chatscope/chat-ui-kit-styles/dist/default/styles.min.css';

export default function SponsorTeamChat({ teamId, onClose }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const messagesContainerRef = useRef(null);

  useEffect(() => {
    loadMessages();
    connectToChat();

    return () => {
      disconnectFromChat();
    };
  }, [teamId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectToChat = () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    chatService.connect(token);
    
    // Wait for connection before joining
    if (chatService.socket) {
      chatService.socket.once('connect', () => {
        chatService.joinSponsorTeamChat(teamId);
      });
      
      // If already connected, join immediately
      if (chatService.isConnected) {
        chatService.joinSponsorTeamChat(teamId);
      }
    }

    // Set up event listeners
    chatService.onSponsorTeamMessage(handleNewMessage);
    chatService.onError(handleError);
    chatService.onSponsorTeamTyping(handleUserTyping);
    chatService.onSponsorTeamStopTyping(handleUserStopTyping);
    chatService.onJoinedSponsorTeamChat(() => {
      console.log('Joined sponsor-team chat');
    });
  };

  const disconnectFromChat = () => {
    chatService.leaveSponsorTeamChat(teamId);
    if (handleNewMessage) {
      chatService.offSponsorTeamMessage(handleNewMessage);
    }
    chatService.offAll();
  };

  const loadMessages = async () => {
    try {
      setLoading(true);
      const response = await chatAPI.getSponsorTeamMessages(teamId, { limit: 100 });
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (message) => {
    setMessages((prev) => [...prev, message]);
  };

  const handleError = (error) => {
    console.error('Chat error:', error);
    alert(error.message || 'An error occurred in the chat');
  };

  const handleUserTyping = (data) => {
    if (data.userId !== user?.id) {
      setTypingUsers((prev) => {
        if (!prev.find(u => u.userId === data.userId)) {
          return [...prev, { userId: data.userId, username: data.username }];
        }
        return prev;
      });
    }
  };

  const handleUserStopTyping = (data) => {
    setTypingUsers((prev) => prev.filter(u => u.userId !== data.userId));
  };

  const handleSendMessage = async (innerHtml, textContent, innerText) => {
    const messageText = innerText || textContent || newMessage.trim();
    if (!messageText || sending) return;

    const messageToSend = messageText;
    setNewMessage('');
    setSending(true);

    try {
      // Try Socket.IO first if connected
      const isSocketConnected = chatService.socket && chatService.isConnected;
      if (isSocketConnected) {
        chatService.sendSponsorTeamMessage(teamId, messageToSend);
      } else {
        // Fallback to REST API if Socket.IO is not connected
        console.log('Socket.IO not connected, using REST API fallback');
        const response = await chatAPI.sendSponsorTeamMessage(teamId, { message: messageToSend });
        // Add the message to the list immediately
        if (response.data && response.data.message) {
          handleNewMessage({
            ...response.data.message,
            username: user?.username,
            role: user?.role
          });
        }
      }
      
      chatService.emitSponsorTeamStopTyping(teamId);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Failed to send message. Please try again.');
      setNewMessage(messageToSend);
    } finally {
      setSending(false);
    }
  };

  const handleInputChange = (value) => {
    setNewMessage(value);

    // Emit typing indicator
    chatService.emitSponsorTeamTyping(teamId);

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      chatService.emitSponsorTeamStopTyping(teamId);
    }, 3000);
  };

  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  const getInitials = (username) => {
    if (!username) return 'U';
    return username.substring(0, 2).toUpperCase();
  };

  const getRoleBadge = (role) => {
    if (role === 'sponsor') {
      return '🏢';
    } else if (role === 'lead') {
      return '👑';
    }
    return '👤';
  };

  // Convert messages to ChatScope format
  const chatScopeMessages = messages.map((msg) => {
    const isOwnMessage = msg.sender_id === user?.id;
    const isSponsor = msg.role === 'sponsor';
    
    return {
      type: 'text',
      message: msg.message,
      sentTime: msg.created_at,
      sender: msg.username,
      direction: isOwnMessage ? 'outgoing' : 'incoming',
      position: 'single',
      avatar: getInitials(msg.username),
      avatarSpacer: !isOwnMessage,
      status: 'sent',
      role: msg.role,
      isSponsor: isSponsor
    };
  });

  // Convert typing users to ChatScope format
  const typingIndicator = typingUsers.length > 0 ? {
    content: `${typingUsers.map(u => u.username).join(', ')} ${typingUsers.length === 1 ? 'is' : 'are'} typing...`
  } : null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-[#7C3AED] to-[#6D28D9]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <span className="text-white text-lg">💼</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Sponsor-Team Chat</h2>
              <p className="text-xs text-white/80">Communication with sponsors</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
            aria-label="Close chat"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ChatScope Chat Container */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <MainContainer>
            <ChatContainer>
              <MessageList
                loading={loading}
                typingIndicator={typingIndicator}
              >
                {loading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                    <div className="flex flex-col items-center space-y-3">
                      <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#7C3AED] border-t-transparent"></div>
                      <p className="text-gray-500 text-sm">Loading messages...</p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', padding: '2rem' }}>
                    <div className="w-20 h-20 bg-[#7C3AED]/10 rounded-full flex items-center justify-center mb-4">
                      <span className="text-4xl">💼</span>
                    </div>
                    <p className="text-gray-500 text-lg font-medium">No messages yet</p>
                    <p className="text-gray-400 text-sm mt-1">Start the conversation with sponsors!</p>
                  </div>
                ) : (
                  chatScopeMessages.map((msg, index) => {
                    const isSponsor = msg.isSponsor;
                    return (
                      <Message
                        key={`${msg.sentTime}-${index}`}
                        model={{
                          message: msg.message,
                          sentTime: msg.sentTime,
                          sender: msg.sender,
                          direction: msg.direction,
                          position: msg.position,
                          type: msg.type
                        }}
                      >
                        {msg.direction === 'incoming' && (
                          <Avatar
                            src={undefined}
                            name={msg.avatar}
                            style={{
                              backgroundColor: isSponsor ? '#7C3AED' : '#0999B3',
                              color: 'white',
                              fontSize: '0.75rem',
                              fontWeight: 'bold',
                              width: '32px',
                              height: '32px'
                            }}
                          />
                        )}
                        <Message.Header
                          sender={msg.direction === 'incoming' ? `${msg.isSponsor ? '🏢 ' : ''}${msg.sender}${msg.isSponsor ? ' (Sponsor)' : ''}` : undefined}
                          sentTime={formatTime(msg.sentTime)}
                        />
                        {msg.direction === 'outgoing' && (
                          <Avatar
                            src={undefined}
                            name={getInitials(user?.username)}
                            style={{
                              backgroundColor: user?.role === 'sponsor' ? '#7C3AED' : '#0999B3',
                              color: 'white',
                              fontSize: '0.75rem',
                              fontWeight: 'bold',
                              width: '32px',
                              height: '32px'
                            }}
                          />
                        )}
                      </Message>
                    );
                  })
                )}
              </MessageList>
              <MessageInput
                placeholder={!user ? "Please log in to send messages" : "Type a message..."}
                onSend={handleSendMessage}
                onChange={handleInputChange}
                value={newMessage}
                disabled={sending || !user}
                attachButton={false}
                sendButton={true}
                style={{
                  backgroundColor: 'white',
                  borderTop: '1px solid #e5e7eb',
                  minHeight: '60px',
                  zIndex: 10,
                  position: 'relative'
                }}
              />
            </ChatContainer>
          </MainContainer>
        </div>
      </div>
    </div>
  );
}

