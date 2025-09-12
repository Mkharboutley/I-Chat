import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  ArrowLeft, 
  Plus, 
  Camera, 
  Type, 
  Palette, 
  Play,
  Heart,
  MessageCircle,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const StoriesScreen = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [storyContent, setStoryContent] = useState('');
  const [storyType, setStoryType] = useState('text');

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      const response = await axios.get('/stories');
      setStories(response.data);
    } catch (error) {
      console.error('Error fetching stories:', error);
    } finally {
      setLoading(false);
    }
  };

  const createStory = async () => {
    if (!storyContent.trim()) return;

    try {
      await axios.post('/stories', {
        content: storyContent.trim(),
        media_type: storyType
      });
      
      setStoryContent('');
      setShowCreateModal(false);
      toast.success('Story created!');
      fetchStories();
    } catch (error) {
      toast.error('Failed to create story');
    }
  };

  const viewStory = async (storyId) => {
    try {
      await axios.post(`/stories/${storyId}/view`);
    } catch (error) {
      console.error('Error viewing story:', error);
    }
  };

  const getInitials = (name) => {
    return name ? name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2) : '';
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'now';
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  };

  return (
    <div className="h-screen bg-black text-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 safe-area-top">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/home')}
            className="p-2 rounded-full hover:bg-gray-800 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-semibold">Stories</h1>
        </div>
        
        <button
          onClick={() => setShowCreateModal(true)}
          className="p-2 rounded-full hover:bg-gray-800 transition-colors"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Stories Grid */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
        ) : (
          <div className="p-4">
            {/* My Story */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">My Story</h3>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center">
                    {user?.avatar ? (
                      <img 
                        src={user.avatar} 
                        alt="My Story" 
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-semibold">
                        {getInitials(user?.name || '')}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="absolute -bottom-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center border-2 border-black"
                  >
                    <Plus className="w-3 h-3 text-white" />
                  </button>
                </div>
                <div>
                  <p className="font-medium">Add to your story</p>
                  <p className="text-sm text-gray-400">Share a moment</p>
                </div>
              </div>
            </div>

            {/* Recent Stories */}
            {stories.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-3">Recent</h3>
                <div className="space-y-4">
                  {stories.map((story) => (
                    <div
                      key={story.id}
                      onClick={() => viewStory(story.id)}
                      className="flex items-center space-x-4 p-3 rounded-xl hover:bg-gray-900 cursor-pointer transition-colors"
                    >
                      <div className="relative">
                        <div className="w-14 h-14 rounded-full p-0.5 story-ring">
                          <div className="w-full h-full bg-gray-700 rounded-full flex items-center justify-center">
                            <span className="text-white font-medium text-sm">
                              {getInitials('User')}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">User Story</h4>
                          <span className="text-xs text-gray-400">
                            {formatTime(story.created_at)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-400 truncate">
                          {story.content}
                        </p>
                        <div className="flex items-center space-x-4 mt-1">
                          <div className="flex items-center space-x-1">
                            <Eye className="w-3 h-3 text-gray-500" />
                            <span className="text-xs text-gray-500">
                              {story.viewers?.length || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stories.length === 0 && !loading && (
              <div className="text-center py-12">
                <Camera className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No stories yet</h3>
                <p className="text-gray-400 mb-6">Share your first story to get started</p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-blue-500 text-white px-6 py-2 rounded-full hover:bg-blue-600 transition-colors"
                >
                  Create Story
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Story Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-md">
            <div className="p-4 border-b border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Create Story</h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-4">
              {/* Story Type Selection */}
              <div className="flex space-x-2 mb-4">
                <button
                  onClick={() => setStoryType('text')}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg transition-colors ${
                    storyType === 'text' ? 'bg-blue-500' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <Type className="w-4 h-4" />
                  <span>Text</span>
                </button>
                <button
                  onClick={() => setStoryType('image')}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg transition-colors ${
                    storyType === 'image' ? 'bg-blue-500' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Photo</span>
                </button>
              </div>

              {/* Content Input */}
              <div className="mb-6">
                <textarea
                  value={storyContent}
                  onChange={(e) => setStoryContent(e.target.value)}
                  placeholder="What's on your mind?"
                  className="w-full p-4 bg-gray-800 rounded-lg text-white placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                />
              </div>

              {/* Story Preview */}
              {storyContent && (
                <div className="mb-4 p-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg text-center">
                  <p className="text-white font-medium">{storyContent}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2 px-4 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={createStory}
                  disabled={!storyContent.trim()}
                  className="flex-1 py-2 px-4 bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Share
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoriesScreen;