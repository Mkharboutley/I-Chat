import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';
import { 
  MessageCircle, 
  Search, 
  Plus, 
  MoreVertical, 
  Archive, 
  Settings, 
  Users, 
  Bookmark,
  Camera,
  Edit3,
  Moon,
  Sun
} from 'lucide-react';

const HomeScreen = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { chats, loading, fetchChats, deleteChat, searchUsers, addContact, createChat } = useChat();
  const { toggleTheme, isDark } = useTheme();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Search users
  useEffect(() => {
    const searchUsersDebounced = async () => {
      if (searchQuery.trim().length > 2) {
        setSearchLoading(true);
        try {
          const results = await searchUsers(searchQuery);
          setSearchResults(results);
        } catch (error) {
          console.error('Search error:', error);
        } finally {
          setSearchLoading(false);
        }
      } else {
        setSearchResults([]);
      }
    };

    const timer = setTimeout(searchUsersDebounced, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers]);

  const handleChatClick = (chat) => {
    navigate(`/chat/${chat.id}`);
  };

  const handleDeleteChat = async (chatId, e) => {
    e.stopPropagation();
    try {
      await deleteChat(chatId);
      toast.success('Chat deleted');
    } catch (error) {
      toast.error('Failed to delete chat');
    }
  };

  const handleStartChat = async (contactId) => {
    try {
      setSearchLoading(true);
      const chatId = await createChat(contactId);
      await addContact(contactId);
      
      // Close modal and clear search
      setShowNewChatModal(false);
      setSearchQuery('');
      setSearchResults([]);
      
      // Small delay to ensure modal is closed
      setTimeout(() => {
        navigate(`/chat/${chatId}`);
      }, 100);
      
    } catch (error) {
      toast.error('Failed to start chat');
    } finally {
      setSearchLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 24 * 60 * 60 * 1000) {
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } else if (diff < 7 * 24 * 60 * 60 * 1000) {
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  const getInitials = (name) => {
    return name ? name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2) : '';
  };

  return (
    <div className="h-screen flex flex-col" style={{background: 'var(--color-primary)'}}>
      {/* Header */}
      <div className="safe-area-top" style={{background: 'var(--color-gradient)'}}>
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-white">ChatApp</h1>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
                title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {isDark ? <Sun className="w-5 h-5 text-white" /> : <Moon className="w-5 h-5 text-white" />}
              </button>
              <button
                onClick={() => setShowSearch(!showSearch)}
                className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
              >
                <Search className="w-5 h-5 text-white" />
              </button>
              <button
                onClick={() => setShowNewChatModal(true)}
                className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
              >
                <Plus className="w-5 h-5 text-white" />
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
              >
                <MoreVertical className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
          
          {/* Search Bar */}
          {showSearch && (
            <div className="mt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white text-opacity-60" />
                <input
                  type="text"
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white bg-opacity-10 text-white placeholder-white placeholder-opacity-60 rounded-xl focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-30 backdrop-blur-lg border border-white border-opacity-20"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stories Section */}
      <div className="card-primary mx-4 mt-4 p-4">
        <div className="flex items-center space-x-4 overflow-x-auto">
          {/* My Story */}
          <div className="flex-shrink-0 flex flex-col items-center space-y-2">
            <div className="relative">
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center border-2"
                style={{
                  background: 'var(--color-surface)',
                  borderColor: 'var(--color-border)'
                }}
              >
                {user?.avatar ? (
                  <img 
                    src={user.avatar} 
                    alt="My Story" 
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full flex items-center justify-center" style={{background: 'var(--color-accent)'}}>
                    <span className="text-white font-semibold text-sm">
                      {getInitials(user?.name || '')}
                    </span>
                  </div>
                )}
              </div>
              <button 
                onClick={() => navigate('/stories')}
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center border-2"
                style={{
                  background: 'var(--color-success)',
                  borderColor: 'var(--color-primary)'
                }}
              >
                <Plus className="w-3 h-3 text-white" />
              </button>
            </div>
            <span className="text-xs text-center" style={{color: 'var(--color-textSecondary)'}}>My Story</span>
          </div>
          
          {/* Other Stories Placeholder */}
          {[1, 2, 3, 4].map((story) => (
            <div key={story} className="flex-shrink-0 flex flex-col items-center space-y-2">
              <div className="story-ring w-16 h-16">
                <div 
                  className="w-full h-full rounded-full"
                  style={{background: 'var(--color-surface)'}}
                ></div>
              </div>
              <span className="text-xs text-center" style={{color: 'var(--color-textSecondary)'}}>Story {story}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar mt-4">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="loading-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 px-4">
            <div 
              className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
              style={{background: 'var(--color-surface)'}}
            >
              <MessageCircle className="w-10 h-10" style={{color: 'var(--color-textMuted)'}} />
            </div>
            <h3 className="text-xl font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>No chats yet</h3>
            <p className="text-center mb-6" style={{color: 'var(--color-textSecondary)'}}>
              Start a conversation by tapping the + button above
            </p>
            <button
              onClick={() => setShowNewChatModal(true)}
              className="btn-primary px-8 py-3 rounded-full"
            >
              Start chatting
            </button>
          </div>
        ) : (
          <div className="px-4 space-y-2">
            {chats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => handleChatClick(chat)}
                className="p-4 flex items-center space-x-4 rounded-xl cursor-pointer transition-all duration-200 hover:scale-[1.02] card-primary group"
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div 
                    className="w-14 h-14 rounded-full flex items-center justify-center"
                    style={{background: 'var(--color-surface)'}}
                  >
                    {chat.other_user?.avatar ? (
                      <img 
                        src={chat.other_user.avatar} 
                        alt={chat.other_user.name} 
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="font-semibold" style={{color: 'var(--color-accent)'}}>
                        {getInitials(chat.other_user?.name || '')}
                      </span>
                    )}
                  </div>
                  {/* Online Status */}
                  {chat.other_user?.is_online && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full status-online"></div>
                  )}
                </div>

                {/* Chat Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-base font-semibold truncate" style={{color: 'var(--color-textPrimary)'}}>
                      {chat.other_user?.name || 'Unknown User'}
                    </h3>
                    <span className="text-xs" style={{color: 'var(--color-textMuted)'}}>
                      {formatTime(chat.last_message_time)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm truncate" style={{color: 'var(--color-textSecondary)'}}>
                      {chat.last_message || 'No messages yet'}
                    </p>
                    <div className="flex items-center space-x-2">
                      {chat.unread_count > 0 && (
                        <span 
                          className="text-xs rounded-full px-2 py-1 min-w-[20px] text-center text-white font-medium"
                          style={{background: 'var(--color-accent)'}}
                        >
                          {chat.unread_count > 99 ? '99+' : chat.unread_count}
                        </span>
                      )}
                      {chat.is_muted && (
                        <div className="w-4 h-4" style={{color: 'var(--color-textMuted)'}}>
                          <svg fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.737L4.446 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.446l3.937-3.737z" clipRule="evenodd" />
                            <path d="M17.293 13.293a1 1 0 001.414 1.414l-2-2a1 1 0 00-1.414-1.414l2 2z" />
                            <path d="M15.293 11.293a1 1 0 001.414 1.414l-2-2a1 1 0 00-1.414-1.414l2 2z" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Menu Button */}
                <button
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-2 rounded-full transition-all hover:bg-red-500 hover:bg-opacity-10"
                >
                  <MoreVertical className="w-4 h-4" style={{color: 'var(--color-textMuted)'}} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="safe-area-bottom card-primary mx-4 mb-4 rounded-2xl">
        <div className="flex justify-around py-3">
          <button className="flex flex-col items-center py-2 px-4 rounded-xl transition-colors" style={{color: 'var(--color-accent)'}}>
            <MessageCircle className="w-6 h-6" />
            <span className="text-xs mt-1 font-medium">Chats</span>
          </button>
          <button 
            onClick={() => navigate('/stories')}
            className="flex flex-col items-center py-2 px-4 rounded-xl transition-colors hover:bg-opacity-10"
            style={{color: 'var(--color-textMuted)'}}
          >
            <Camera className="w-6 h-6" />
            <span className="text-xs mt-1">Stories</span>
          </button>
          <button className="flex flex-col items-center py-2 px-4 rounded-xl transition-colors hover:bg-opacity-10" style={{color: 'var(--color-textMuted)'}}>
            <Users className="w-6 h-6" />
            <span className="text-xs mt-1">Contacts</span>
          </button>
          <button 
            onClick={() => navigate('/profile')}
            className="flex flex-col items-center py-2 px-4 rounded-xl transition-colors hover:bg-opacity-10"
            style={{color: 'var(--color-textMuted)'}}
          >
            <Settings className="w-6 h-6" />
            <span className="text-xs mt-1">Settings</span>
          </button>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-end justify-center z-50" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowNewChatModal(false);
            setSearchQuery('');
            setSearchResults([]);
          }
        }}>
          <div className="card-primary w-full max-w-md max-h-96 rounded-t-3xl safe-area-bottom" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b" style={{borderColor: 'var(--color-border)'}}>
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold" style={{color: 'var(--color-textPrimary)'}}>New Chat</h3>
                <button
                  onClick={() => {
                    setShowNewChatModal(false);
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="text-3xl font-light hover:opacity-70 transition-opacity"
                  style={{color: 'var(--color-textMuted)'}}
                >
                  ×
                </button>
              </div>
              <div className="mt-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{color: 'var(--color-textMuted)'}} />
                  <input
                    type="text"
                    placeholder="Search users by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input-primary w-full pl-12 pr-4 py-4"
                    autoFocus
                  />
                </div>
              </div>
            </div>
            
            <div className="max-h-64 overflow-y-auto custom-scrollbar">
              {searchLoading ? (
                <div className="flex items-center justify-center h-20">
                  <div className="loading-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-12">
                  <div 
                    className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                    style={{background: 'var(--color-surface)'}}
                  >
                    <Search className="w-8 h-8" style={{color: 'var(--color-textMuted)'}} />
                  </div>
                  <p style={{color: 'var(--color-textMuted)'}}>
                    {searchQuery.length > 2 ? 'No users found' : 'Start typing to search users'}
                  </p>
                </div>
              ) : (
                <div className="p-2">
                  {searchResults.map((searchUser) => (
                    <button
                      key={searchUser.id}
                      onClick={() => handleStartChat(searchUser.id)}
                      disabled={searchLoading}
                      className="w-full p-4 flex items-center space-x-4 hover:bg-opacity-50 cursor-pointer transition-all duration-200 disabled:opacity-50 rounded-xl"
                      style={{
                        ':hover': {
                          background: 'var(--color-messageHover)'
                        }
                      }}
                    >
                      <div 
                        className="w-12 h-12 rounded-full flex items-center justify-center"
                        style={{background: 'var(--color-surface)'}}
                      >
                        {searchUser.avatar ? (
                          <img 
                            src={searchUser.avatar} 
                            alt={searchUser.name} 
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="font-semibold" style={{color: 'var(--color-accent)'}}>
                            {getInitials(searchUser.name)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 text-left">
                        <h4 className="font-semibold" style={{color: 'var(--color-textPrimary)'}}>
                          {searchUser.name}
                        </h4>
                        <p className="text-sm" style={{color: 'var(--color-textSecondary)'}}>
                          {searchUser.email}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeScreen;