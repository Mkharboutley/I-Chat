import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState({});
  const [loading, setLoading] = useState(false);

  // Fetch all chats
  const fetchChats = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await axios.get('/chats');
      setChats(response.data);
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch messages for a specific chat
  const fetchMessages = useCallback(async (chatId, skip = 0, limit = 50) => {
    if (!chatId) return;

    try {
      const response = await axios.get(`/chats/${chatId}/messages`, {
        params: { skip, limit }
      });
      
      setMessages(prev => ({
        ...prev,
        [chatId]: skip === 0 ? response.data : [...(prev[chatId] || []), ...response.data]
      }));

      return response.data;
    } catch (error) {
      console.error('Error fetching messages:', error);
      return [];
    }
  }, []);

  // Send a message
  const sendMessage = useCallback(async (chatId, content, messageType = 'text', replyTo = null) => {
    if (!chatId || !content.trim()) return;

    try {
      const response = await axios.post('/messages', {
        chat_id: chatId,
        content: content.trim(),
        message_type: messageType,
        reply_to: replyTo
      });

      const newMessage = response.data;

      // Add message to local state
      setMessages(prev => ({
        ...prev,
        [chatId]: [...(prev[chatId] || []), newMessage]
      }));

      // Update chat last message
      setChats(prev => prev.map(chat => 
        chat.id === chatId 
          ? { 
              ...chat, 
              last_message: content, 
              last_message_time: newMessage.created_at 
            }
          : chat
      ));

      return newMessage;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }, []);

  // Create or get existing chat
  const createChat = useCallback(async (contactId) => {
    try {
      const response = await axios.post('/chats', null, {
        params: { contact_id: contactId }
      });
      
      const chatId = response.data.chat_id;
      
      // Refresh chats to get the new chat
      await fetchChats();
      
      return chatId;
    } catch (error) {
      console.error('Error creating chat:', error);
      throw error;
    }
  }, [fetchChats]);

  // Delete a chat
  const deleteChat = useCallback(async (chatId) => {
    try {
      await axios.delete(`/chats/${chatId}`);
      
      // Remove from local state
      setChats(prev => prev.filter(chat => chat.id !== chatId));
      setMessages(prev => {
        const newMessages = { ...prev };
        delete newMessages[chatId];
        return newMessages;
      });

      // If this was the current chat, clear it
      if (currentChat?.id === chatId) {
        setCurrentChat(null);
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
      throw error;
    }
  }, [currentChat]);

  // React to a message
  const reactToMessage = useCallback(async (messageId, emoji) => {
    try {
      await axios.post(`/messages/${messageId}/react`, null, {
        params: { emoji }
      });

      // Update message reactions in local state
      setMessages(prev => {
        const newMessages = { ...prev };
        Object.keys(newMessages).forEach(chatId => {
          newMessages[chatId] = newMessages[chatId].map(msg =>
            msg.id === messageId
              ? { ...msg, reactions: { ...msg.reactions, [emoji]: [user.id] } }
              : msg
          );
        });
        return newMessages;
      });
    } catch (error) {
      console.error('Error reacting to message:', error);
      throw error;
    }
  }, [user]);

  // Search users
  const searchUsers = useCallback(async (query) => {
    if (!query.trim()) return [];

    try {
      const response = await axios.get('/users/search', {
        params: { query: query.trim() }
      });
      return response.data;
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }, []);

  // Add contact
  const addContact = useCallback(async (contactId) => {
    try {
      await axios.post('/contacts', null, {
        params: { contact_id: contactId }
      });
      return { success: true };
    } catch (error) {
      console.error('Error adding contact:', error);
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Failed to add contact' 
      };
    }
  }, []);

  // Load initial chats when user changes
  useEffect(() => {
    if (user) {
      fetchChats();
    } else {
      setChats([]);
      setMessages({});
      setCurrentChat(null);
    }
  }, [user, fetchChats]);

  const value = {
    chats,
    currentChat,
    setCurrentChat,
    messages,
    loading,
    fetchChats,
    fetchMessages,
    sendMessage,
    createChat,
    deleteChat,
    reactToMessage,
    searchUsers,
    addContact
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};