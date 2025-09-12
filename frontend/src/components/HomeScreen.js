import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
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
  Edit3
} from 'lucide-react';

const HomeScreen = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { chats, loading, fetchChats, deleteChat, searchUsers, addContact, createChat } = useChat();
  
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
    <div className="h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="bg-emerald-600 text-white safe-area-top">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <h1 className="text-xl font-semibold">ChatApp</h1>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowSearch(!showSearch)}
                className="p-2 rounded-full hover:bg-emerald-700 transition-colors"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowNewChatModal(true)}
                className="p-2 rounded-full hover:bg-emerald-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="p-2 rounded-full hover:bg-emerald-700 transition-colors"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          {/* Search Bar */}
          {showSearch && (
            <div className="mt-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-emerald-200" />
                <input
                  type="text"
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-emerald-700 text-white placeholder-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stories Section */}
      <div className="bg-white border-b border-gray-100">
        <div className="px-4 py-3">
          <div className="flex items-center space-x-4 overflow-x-auto">
            {/* My Story */}
            <div className="flex-shrink-0 flex flex-col items-center space-y-1">
              <div className="relative">
                <div className="w-14 h-14 bg-gray-200 rounded-full flex items-center justify-center border-2 border-gray-300">
                  {user?.avatar ? (
                    <img 
                      src={user.avatar} 
                      alt="My Story" 
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-emerald-100 flex items-center justify-center">
                      <span className="text-emerald-600 font-semibold text-sm">
                        {getInitials(user?.name || '')}
                      </span>
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => navigate('/stories')}
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white"
                >
                  <Plus className="w-3 h-3 text-white" />
                </button>
              </div>
              <span className="text-xs text-gray-600 text-center">My Story</span>
            </div>
            
            {/* Other Stories */}
            {[1, 2, 3, 4].map((story) => (
              <div key={story} className="flex-shrink-0 flex flex-col items-center space-y-1">
                <div className="w-14 h-14 rounded-full p-0.5 story-ring">
                  <div className="w-full h-full bg-gray-300 rounded-full"></div>
                </div>
                <span className="text-xs text-gray-600 text-center">Story {story}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
          </div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 px-4">
            <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No chats yet</h3>
            <p className="text-gray-500 text-center mb-6">
              Start a conversation by tapping the + button above
            </p>
            <button
              onClick={() => setShowNewChatModal(true)}
              className="bg-emerald-500 text-white px-6 py-2 rounded-full hover:bg-emerald-600 transition-colors"
            >
              Start chatting
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {chats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => handleChatClick(chat)}
                className="px-4 py-3 flex items-center space-x-3 hover:bg-gray-50 cursor-pointer transition-colors active:bg-gray-100"
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                    {chat.other_user?.avatar ? (
                      <img 
                        src={chat.other_user.avatar} 
                        alt={chat.other_user.name} 
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-gray-600 font-medium text-sm">
                        {getInitials(chat.other_user?.name || '')}
                      </span>
                    )}
                  </div>
                  {/* Online Status */}
                  {chat.other_user?.is_online && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>

                {/* Chat Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {chat.other_user?.name || 'Unknown User'}
                    </h3>
                    <span className="text-xs text-gray-500">
                      {formatTime(chat.last_message_time)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500 truncate">
                      {chat.last_message || 'No messages yet'}
                    </p>
                    <div className="flex items-center space-x-1">
                      {chat.unread_count > 0 && (
                        <span className="bg-emerald-500 text-white text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
                          {chat.unread_count > 99 ? '99+' : chat.unread_count}
                        </span>
                      )}
                      {chat.is_muted && (
                        <div className="w-4 h-4 text-gray-400">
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

                {/* Long Press Menu */}
                <button
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-gray-200 transition-all"
                >
                  <MoreVertical className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="bg-white border-t border-gray-200 safe-area-bottom">
        <div className="flex justify-around py-2">
          <button className="flex flex-col items-center py-2 px-4 text-emerald-600">
            <MessageCircle className="w-5 h-5" />
            <span className="text-xs mt-1">Chats</span>
          </button>
          <button 
            onClick={() => navigate('/stories')}
            className="flex flex-col items-center py-2 px-4 text-gray-400"
          >
            <Camera className="w-5 h-5" />
            <span className="text-xs mt-1">Stories</span>
          </button>
          <button className="flex flex-col items-center py-2 px-4 text-gray-400">
            <Users className="w-5 h-5" />
            <span className="text-xs mt-1">Contacts</span>
          </button>
          <button 
            onClick={() => navigate('/profile')}
            className="flex flex-col items-center py-2 px-4 text-gray-400"
          >
            <Settings className="w-5 h-5" />
            <span className="text-xs mt-1">Settings</span>
          </button>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowNewChatModal(false);
            setSearchQuery('');
            setSearchResults([]);
          }
        }}>
          <div className="bg-white w-full max-w-md max-h-96 rounded-t-2xl safe-area-bottom" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">New Chat</h3>
                <button
                  onClick={() => {
                    setShowNewChatModal(false);
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
              <div className="mt-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search users by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    autoFocus
                  />
                </div>
              </div>
            </div>
            
            <div className="max-h-64 overflow-y-auto">
              {searchLoading ? (
                <div className="flex items-center justify-center h-20">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500"></div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {searchQuery.length > 2 ? 'No users found' : 'Start typing to search users'}
                </div>
              ) : (
                <div className="p-2">
                  {searchResults.map((searchUser) => (
                    <button
                      key={searchUser.id}
                      onClick={() => handleStartChat(searchUser.id)}
                      disabled={searchLoading}
                      className="w-full p-4 flex items-center space-x-4 hover:bg-gray-50 cursor-pointer transition-all duration-200 disabled:opacity-50 rounded-xl"
                    >
                      <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                        {searchUser.avatar ? (
                          <img 
                            src={searchUser.avatar} 
                            alt={searchUser.name} 
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-gray-600 font-medium text-sm">
                            {getInitials(searchUser.name)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 text-left">
                        <h4 className="text-sm font-medium text-gray-900">{searchUser.name}</h4>
                        <p className="text-xs text-gray-500">{searchUser.email}</p>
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