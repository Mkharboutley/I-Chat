import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Camera, 
  Edit3, 
  Bell, 
  Shield, 
  HelpCircle, 
  LogOut,
  Trash2,
  User,
  Mail,
  Phone,
  Globe,
  Moon,
  Sun,
  Lock,
  Eye,
  UserX,
  Palette
} from 'lucide-react';

const ProfileScreen = () => {
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({
    name: user?.name || '',
    bio: user?.bio || ''
  });

  const handleSaveProfile = async () => {
    try {
      const result = await updateProfile(editData);
      if (result.success) {
        toast.success('Profile updated successfully');
        setEditMode(false);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const getInitials = (name) => {
    return name ? name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2) : '';
  };

  const menuItems = [
    {
      icon: Bell,
      title: 'Notifications',
      description: 'Manage your notification preferences',
      action: () => toast.info('Notifications settings - Coming soon!')
    },
    {
      icon: Shield,
      title: 'Privacy & Security',
      description: 'Control your privacy settings',
      action: () => toast.info('Privacy settings - Coming soon!')
    },
    {
      icon: Moon,
      title: 'Appearance',
      description: 'Choose your theme preference',
      action: () => toast.info('Theme settings - Coming soon!')
    },
    {
      icon: Globe,
      title: 'Language',
      description: 'Change your language',
      action: () => toast.info('Language settings - Coming soon!')
    },
    {
      icon: HelpCircle,
      title: 'Help & Support',
      description: 'Get help and contact support',
      action: () => toast.info('Help & Support - Coming soon!')
    }
  ];

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm safe-area-top">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/home')}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-semibold text-gray-900">Profile</h1>
          </div>
          
          <button
            onClick={() => setEditMode(!editMode)}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <Edit3 className="w-5 h-5 text-gray-700" />
          </button>
        </div>
      </div>

      {/* Profile Info */}
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 py-6">
          <div className="flex flex-col items-center">
            {/* Avatar */}
            <div className="relative">
              <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center">
                {user?.avatar ? (
                  <img 
                    src={user.avatar} 
                    alt="Profile" 
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-emerald-600 font-semibold text-2xl">
                    {getInitials(user?.name || '')}
                  </span>
                )}
              </div>
              <button className="absolute -bottom-1 -right-1 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white shadow-lg">
                <Camera className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* User Info */}
            <div className="mt-4 text-center w-full">
              {editMode ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="text-xl font-semibold text-center border-b border-gray-300 focus:border-emerald-500 focus:outline-none bg-transparent w-full"
                    placeholder="Your name"
                  />
                  <textarea
                    value={editData.bio}
                    onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                    placeholder="Add a bio..."
                    className="text-gray-600 text-center border border-gray-300 rounded-lg p-2 focus:border-emerald-500 focus:outline-none w-full resize-none"
                    rows={2}
                  />
                  <div className="flex space-x-3">
                    <button
                      onClick={() => setEditMode(false)}
                      className="flex-1 py-2 px-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveProfile}
                      className="flex-1 py-2 px-4 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {user?.name || 'No name set'}
                  </h2>
                  <p className="text-gray-600 mt-1">
                    {user?.bio || 'No bio yet'}
                  </p>
                  <p className="text-sm text-gray-500 mt-2 flex items-center justify-center">
                    <Mail className="w-4 h-4 mr-1" />
                    {user?.email}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="bg-white mt-4 mx-4 rounded-lg shadow-sm">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={item.action}
              className="w-full flex items-center space-x-4 p-4 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
            >
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <item.icon className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1 text-left">
                <h3 className="font-medium text-gray-900">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.description}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Danger Zone */}
        <div className="bg-white mt-4 mx-4 rounded-lg shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-medium text-gray-900 mb-2">Account</h3>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-4 p-4 hover:bg-red-50 transition-colors text-red-600"
          >
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <LogOut className="w-5 h-5 text-red-600" />
            </div>
            <div className="flex-1 text-left">
              <h3 className="font-medium">Sign Out</h3>
              <p className="text-sm text-red-500">Sign out of your account</p>
            </div>
          </button>

          <button
            onClick={() => toast.error('Account deletion - Contact support')}
            className="w-full flex items-center space-x-4 p-4 hover:bg-red-50 transition-colors text-red-600 border-t border-gray-100"
          >
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-red-600" />
            </div>
            <div className="flex-1 text-left">
              <h3 className="font-medium">Delete Account</h3>
              <p className="text-sm text-red-500">Permanently delete your account</p>
            </div>
          </button>
        </div>

        {/* App Info */}
        <div className="text-center py-6 text-gray-500">
          <p className="text-sm">ChatApp v1.0.0</p>
          <p className="text-xs mt-1">Made with ❤️ for communication</p>
        </div>
      </div>
    </div>
  );
};

export default ProfileScreen;