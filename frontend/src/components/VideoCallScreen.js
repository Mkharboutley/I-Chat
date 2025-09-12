import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';
import AgoraRTC from 'agora-rtc-sdk-ng';
import { 
  AgoraRTCProvider, 
  useJoin, 
  usePublish, 
  useRTCClient, 
  useRemoteUsers,
  RemoteUser,
  LocalVideoTrack,
  useLocalCameraTrack,
  useLocalMicrophoneTrack,
  useRemoteAudioTracks
} from 'agora-rtc-react';
import { 
  PhoneOff, 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Monitor, 
  MonitorOff,
  Users,
  Settings,
  MessageCircle,
  MoreVertical,
  UserPlus,
  Languages,
  Circle,
  Maximize,
  Minimize,
  Volume2,
  VolumeX
} from 'lucide-react';
import VirtualBackgroundComponent from './VirtualBackgroundComponent';
import TranslationComponent from './TranslationComponent';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create Agora client
const agoraClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

const VideoCallScreen = () => {
  const { channelName } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark, theme } = useTheme();
  
  // Call state
  const [callData, setCallData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joined, setJoined] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Media controls state
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenTrack, setScreenTrack] = useState(null);
  
  // UI state
  const [showControls, setShowControls] = useState(true);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showVirtualBackground, setShowVirtualBackground] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  // Remote users and participants
  const [participants, setParticipants] = useState([]);
  const [remoteUsers, setRemoteUsers] = useState([]);
  
  const controlsTimeoutRef = useRef(null);

  // Initialize call data
  useEffect(() => {
    const initializeCall = async () => {
      try {
        // Get call token and data
        const response = await axios.post(`${API}/join-call`, {
          channel_name: channelName
        });
        
        setCallData(response.data);
        setParticipants(response.data.participants || []);
        setLoading(false);
      } catch (error) {
        console.error('Failed to initialize call:', error);
        toast.error('Failed to join call');
        navigate('/home');
      }
    };

    if (channelName && user) {
      initializeCall();
    }
  }, [channelName, user, navigate]);

  // Auto-hide controls
  useEffect(() => {
    const resetControlsTimeout = () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      
      setShowControls(true);
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 5000);
    };

    const handleMouseMove = () => resetControlsTimeout();
    const handleTouchStart = () => resetControlsTimeout();

    resetControlsTimeout();
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('touchstart', handleTouchStart);

    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('touchstart', handleTouchStart);
    };
  }, []);

  // Leave call
  const leaveCall = async () => {
    try {
      if (screenTrack) {
        screenTrack.stop();
        screenTrack.close();
      }
      
      await axios.post(`${API}/leave-call/${channelName}`);
      navigate('/home');
    } catch (error) {
      console.error('Error leaving call:', error);
      navigate('/home');
    }
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Start/stop recording
  const toggleRecording = async () => {
    try {
      if (!isRecording) {
        await axios.post(`${API}/start-recording/${channelName}`);
        setIsRecording(true);
        toast.success('Recording started');
      } else {
        // Stop recording logic would go here
        setIsRecording(false);
        toast.success('Recording stopped');
      }
    } catch (error) {
      console.error('Recording error:', error);
      toast.error('Recording failed');
    }
  };

  // Invite more participants
  const inviteParticipants = () => {
    setShowParticipants(true);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center" style={{background: 'var(--color-primary)'}}>
        <div className="text-center">
          <div className="loading-dots mb-4">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p style={{color: 'var(--color-textPrimary)'}}>Joining call...</p>
        </div>
      </div>
    );
  }

  if (!callData) {
    return (
      <div className="h-screen flex items-center justify-center" style={{background: 'var(--color-primary)'}}>
        <div className="text-center">
          <h2 className="text-xl font-bold mb-4" style={{color: 'var(--color-textPrimary)'}}>Call not found</h2>
          <button onClick={() => navigate('/home')} className="btn-primary">
            Go back to chats
          </button>
        </div>
      </div>
    );
  }

  return (
    <AgoraRTCProvider client={agoraClient}>
      <VideoCallInterface
        callData={callData}
        channelName={channelName}
        user={user}
        onLeaveCall={leaveCall}
        onToggleFullscreen={toggleFullscreen}
        onToggleRecording={toggleRecording}
        onInviteParticipants={inviteParticipants}
        showControls={showControls}
        isFullscreen={isFullscreen}
        isRecording={isRecording}
        participants={participants}
        showTranslation={showTranslation}
        setShowTranslation={setShowTranslation}
        showVirtualBackground={showVirtualBackground}
        setShowVirtualBackground={setShowVirtualBackground}
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        showParticipants={showParticipants}
        setShowParticipants={setShowParticipants}
        isScreenSharing={isScreenSharing}
        setIsScreenSharing={setIsScreenSharing}
        screenTrack={screenTrack}
        setScreenTrack={setScreenTrack}
      />
    </AgoraRTCProvider>
  );
};

// Main video call interface component
const VideoCallInterface = ({
  callData,
  channelName,
  user,
  onLeaveCall,
  onToggleFullscreen,
  onToggleRecording,
  onInviteParticipants,
  showControls,
  isFullscreen,
  isRecording,
  participants,
  showTranslation,
  setShowTranslation,
  showVirtualBackground,
  setShowVirtualBackground,
  showSettings,
  setShowSettings,
  showParticipants,
  setShowParticipants,
  isScreenSharing,
  setIsScreenSharing,
  screenTrack,
  setScreenTrack
}) => {
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);

  // Agora hooks
  const { localCameraTrack } = useLocalCameraTrack();
  const { localMicrophoneTrack } = useLocalMicrophoneTrack();
  const remoteUsers = useRemoteUsers();
  const { isLoading: isJoining } = useJoin({
    appid: callData.app_id,
    channel: channelName,
    token: callData.token,
    uid: callData.uid
  });

  // Publish local tracks
  usePublish([localMicrophoneTrack, localCameraTrack]);
  
  // Handle remote audio
  useRemoteAudioTracks(remoteUsers);

  // Media controls
  const toggleAudio = async () => {
    if (localMicrophoneTrack) {
      const muted = !isAudioMuted;
      await localMicrophoneTrack.setEnabled(!muted);
      setIsAudioMuted(muted);
    }
  };

  const toggleVideo = async () => {
    if (localCameraTrack) {
      const muted = !isVideoMuted;
      await localCameraTrack.setEnabled(!muted);
      setIsVideoMuted(muted);
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        // Start screen sharing
        const screenVideoTrack = await AgoraRTC.createScreenVideoTrack({
          encoderConfig: '1080p_1'
        });
        
        // Unpublish camera track
        if (localCameraTrack) {
          await agoraClient.unpublish([localCameraTrack]);
        }
        
        // Publish screen track
        await agoraClient.publish([screenVideoTrack]);
        setScreenTrack(screenVideoTrack);
        setIsScreenSharing(true);
        toast.success('Screen sharing started');
      } else {
        // Stop screen sharing
        if (screenTrack) {
          await agoraClient.unpublish([screenTrack]);
          screenTrack.stop();
          screenTrack.close();
          setScreenTrack(null);
        }
        
        // Publish camera track again
        if (localCameraTrack) {
          await agoraClient.publish([localCameraTrack]);
        }
        
        setIsScreenSharing(false);
        toast.success('Screen sharing stopped');
      }
    } catch (error) {
      console.error('Screen share toggle failed:', error);
      toast.error('Screen sharing failed');
    }
  };

  return (
    <div className="h-screen relative overflow-hidden" style={{background: 'var(--color-primary)'}}>
      {/* Video Grid */}
      <div className="h-full flex flex-col">
        {/* Main video area */}
        <div className="flex-1 relative">
          {remoteUsers.length === 0 ? (
            // Solo view - just local video
            <div className="h-full flex items-center justify-center">
              <div className="relative">
                {isScreenSharing ? (
                  <div className="w-full h-full bg-black rounded-xl overflow-hidden">
                    <LocalVideoTrack 
                      track={screenTrack} 
                      play={true}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>
                ) : (
                  <div className="w-80 h-60 rounded-xl overflow-hidden shadow-lg">
                    {localCameraTrack && !isVideoMuted ? (
                      <LocalVideoTrack 
                        track={localCameraTrack} 
                        play={true}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center" style={{background: 'var(--color-surface)'}}>
                        <div className="text-center">
                          <div 
                            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-2"
                            style={{background: 'var(--color-accent)'}}
                          >
                            <span className="text-2xl font-semibold text-white">
                              {user.name?.charAt(0)?.toUpperCase()}
                            </span>
                          </div>
                          {isVideoMuted && (
                            <p className="text-sm" style={{color: 'var(--color-textMuted)'}}>Camera off</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Local user label */}
                <div className="absolute bottom-2 left-2 px-2 py-1 bg-black bg-opacity-50 rounded text-white text-xs">
                  You {isAudioMuted && '(muted)'}
                </div>
              </div>
            </div>
          ) : (
            // Multi-user grid view
            <div className={`h-full grid gap-2 p-4 ${
              remoteUsers.length === 1 ? 'grid-cols-2' : 
              remoteUsers.length <= 4 ? 'grid-cols-2 grid-rows-2' : 
              'grid-cols-3 grid-rows-2'
            }`}>
              {/* Local video */}
              <div className="relative rounded-xl overflow-hidden">
                {localCameraTrack && !isVideoMuted ? (
                  <LocalVideoTrack 
                    track={localCameraTrack} 
                    play={true}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center" style={{background: 'var(--color-surface)'}}>
                    <div className="text-center">
                      <div 
                        className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-1"
                        style={{background: 'var(--color-accent)'}}
                      >
                        <span className="text-lg font-semibold text-white">
                          {user.name?.charAt(0)?.toUpperCase()}
                        </span>
                      </div>
                      {isVideoMuted && (
                        <p className="text-xs" style={{color: 'var(--color-textMuted)'}}>Camera off</p>
                      )}
                    </div>
                  </div>
                )}
                <div className="absolute bottom-1 left-1 px-1 py-0.5 bg-black bg-opacity-50 rounded text-white text-xs">
                  You {isAudioMuted && '(muted)'}
                </div>
              </div>
              
              {/* Remote users */}
              {remoteUsers.map((remoteUser) => (
                <div key={remoteUser.uid} className="relative rounded-xl overflow-hidden">
                  <RemoteUser 
                    user={remoteUser}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div className="absolute bottom-1 left-1 px-1 py-0.5 bg-black bg-opacity-50 rounded text-white text-xs">
                    User {remoteUser.uid}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Call controls */}
        <div className={`absolute bottom-0 left-0 right-0 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}>
          <div className="p-6 bg-gradient-to-t from-black via-black to-transparent">
            <div className="flex items-center justify-center space-x-4">
              {/* Audio toggle */}
              <button
                onClick={toggleAudio}
                className={`p-4 rounded-full transition-colors ${
                  isAudioMuted 
                    ? 'bg-red-500 hover:bg-red-600' 
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {isAudioMuted ? (
                  <MicOff className="w-6 h-6 text-white" />
                ) : (
                  <Mic className="w-6 h-6 text-white" />
                )}
              </button>

              {/* Video toggle */}
              <button
                onClick={toggleVideo}
                className={`p-4 rounded-full transition-colors ${
                  isVideoMuted 
                    ? 'bg-red-500 hover:bg-red-600' 
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {isVideoMuted ? (
                  <VideoOff className="w-6 h-6 text-white" />
                ) : (
                  <Video className="w-6 h-6 text-white" />
                )}
              </button>

              {/* Screen share */}
              <button
                onClick={toggleScreenShare}
                className={`p-4 rounded-full transition-colors ${
                  isScreenSharing 
                    ? 'bg-blue-500 hover:bg-blue-600' 
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {isScreenSharing ? (
                  <MonitorOff className="w-6 h-6 text-white" />
                ) : (
                  <Monitor className="w-6 h-6 text-white" />
                )}
              </button>

              {/* Add participants */}
              <button
                onClick={onInviteParticipants}
                className="p-4 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
                disabled={participants.length >= 4}
              >
                <UserPlus className="w-6 h-6 text-white" />
              </button>

              {/* Translation */}
              <button
                onClick={() => setShowTranslation(!showTranslation)}
                className={`p-4 rounded-full transition-colors ${
                  showTranslation 
                    ? 'bg-green-500 hover:bg-green-600' 
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                <Languages className="w-6 h-6 text-white" />
              </button>

              {/* Recording */}
              <button
                onClick={onToggleRecording}
                className={`p-4 rounded-full transition-colors ${
                  isRecording 
                    ? 'bg-red-500 hover:bg-red-600' 
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                <Circle className={`w-6 h-6 text-white ${isRecording ? 'fill-current' : ''}`} />
              </button>

              {/* Fullscreen */}
              <button
                onClick={onToggleFullscreen}
                className="p-4 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="w-6 h-6 text-white" />
                ) : (
                  <Maximize className="w-6 h-6 text-white" />
                )}
              </button>

              {/* End call */}
              <button
                onClick={onLeaveCall}
                className="p-4 rounded-full bg-red-500 hover:bg-red-600 transition-colors"
              >
                <PhoneOff className="w-6 h-6 text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Translation overlay */}
      {showTranslation && (
        <TranslationComponent
          channelName={channelName}
          onClose={() => setShowTranslation(false)}
        />
      )}

      {/* Virtual background controls */}
      {showVirtualBackground && (
        <VirtualBackgroundComponent
          localCameraTrack={localCameraTrack}
          onClose={() => setShowVirtualBackground(false)}
        />
      )}

      {/* Participants modal */}
      {showParticipants && (
        <ParticipantsModal
          participants={participants}
          channelName={channelName}
          onClose={() => setShowParticipants(false)}
        />
      )}
    </div>
  );
};

// Participants management modal
const ParticipantsModal = ({ participants, channelName, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const searchUsers = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${API}/users/search?query=${searchQuery}`);
      setSearchResults(response.data.filter(u => u.id !== user.id && !participants.includes(u.id)));
    } catch (error) {
      console.error('Search failed:', error);
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const inviteUser = async (userId) => {
    try {
      await axios.post(`${API}/invite-to-call`, {
        to_user_id: userId,
        call_type: 'video'
      });
      toast.success('Invitation sent!');
    } catch (error) {
      console.error('Invitation failed:', error);
      toast.error('Failed to send invitation');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="card-primary w-full max-w-md max-h-96 m-4">
        <div className="p-4 border-b" style={{borderColor: 'var(--color-border)'}}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold" style={{color: 'var(--color-textPrimary)'}}>
              Add Participants ({participants.length}/4)
            </h3>
            <button onClick={onClose} className="text-2xl" style={{color: 'var(--color-textMuted)'}}>
              ×
            </button>
          </div>
          
          <div className="mt-3 flex space-x-2">
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-primary flex-1"
            />
            <button onClick={searchUsers} className="btn-primary">
              Search
            </button>
          </div>
        </div>
        
        <div className="p-4 max-h-64 overflow-y-auto">
          {loading ? (
            <div className="text-center py-4">
              <div className="loading-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          ) : searchResults.length === 0 ? (
            <p className="text-center py-4" style={{color: 'var(--color-textMuted)'}}>
              {searchQuery ? 'No users found' : 'Search for users to invite'}
            </p>
          ) : (
            <div className="space-y-2">
              {searchResults.map((searchUser) => (
                <div key={searchUser.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-opacity-50" style={{background: 'var(--color-surface)'}}>
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{background: 'var(--color-accent)'}}
                    >
                      <span className="text-white font-medium">
                        {searchUser.name?.charAt(0)?.toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium" style={{color: 'var(--color-textPrimary)'}}>
                        {searchUser.name}
                      </p>
                      <p className="text-sm" style={{color: 'var(--color-textSecondary)'}}>
                        {searchUser.email}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => inviteUser(searchUser.id)}
                    className="btn-primary text-sm px-3 py-1"
                    disabled={participants.length >= 4}
                  >
                    Invite
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoCallScreen;