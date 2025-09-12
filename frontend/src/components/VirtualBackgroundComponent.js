import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useTheme } from '../context/ThemeContext';
import { X, Palette, Circle, Image, Trash2, Upload } from 'lucide-react';
import VirtualBackgroundExtension from 'agora-extension-virtual-background';
import AgoraRTC from 'agora-rtc-sdk-ng';

const VirtualBackgroundComponent = ({ localCameraTrack, onClose }) => {
  const { isDark } = useTheme();
  const [isExtensionActive, setIsExtensionActive] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState('none');
  const [customImages, setCustomImages] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const extensionRef = useRef(null);
  const processorRef = useRef(null);
  const fileInputRef = useRef(null);

  const predefinedBackgrounds = [
    { id: 'none', type: 'none', name: 'None', preview: null },
    { id: 'blur', type: 'blur', name: 'Blur', preview: '🌫️' },
    { id: 'office', type: 'color', name: 'Office Blue', color: '#2563eb', preview: '🏢' },
    { id: 'nature', type: 'color', name: 'Nature Green', color: '#16a34a', preview: '🌿' },
    { id: 'sunset', type: 'color', name: 'Sunset Orange', color: '#ea580c', preview: '🌅' },
    { id: 'space', type: 'color', name: 'Space Purple', color: '#7c3aed', preview: '🌌' },
  ];

  useEffect(() => {
    const initializeExtension = async () => {
      try {
        if (!localCameraTrack) {
          console.warn('No camera track available for virtual background');
          return;
        }

        // Initialize virtual background extension
        extensionRef.current = new VirtualBackgroundExtension();
        
        // Check browser compatibility
        if (!extensionRef.current.checkCompatibility()) {
          toast.error('Virtual backgrounds not supported in this browser');
          return;
        }

        // Register extension with Agora
        AgoraRTC.registerExtensions([extensionRef.current]);
        
        // Create processor
        processorRef.current = extensionRef.current.createProcessor();
        
        // Initialize processor (WASM files are loaded from CDN)
        await processorRef.current.init('https://download.agora.io/sdk/release/');
        
        console.log('✅ Virtual background extension initialized');
      } catch (error) {
        console.error('Virtual background initialization failed:', error);
        toast.error('Failed to initialize virtual backgrounds');
      }
    };

    initializeExtension();

    return () => {
      // Cleanup on unmount
      if (processorRef.current && isExtensionActive) {
        try {
          localCameraTrack?.unpipe();
          processorRef.current.disable();
        } catch (error) {
          console.error('Cleanup error:', error);
        }
      }
    };
  }, [localCameraTrack]);

  const applyBackground = async (background) => {
    if (!localCameraTrack || !processorRef.current) {
      toast.error('Camera or processor not available');
      return;
    }

    setLoading(true);
    
    try {
      if (background.type === 'none') {
        // Disable virtual background
        if (isExtensionActive) {
          localCameraTrack.unpipe();
          processorRef.current.disable();
          setIsExtensionActive(false);
        }
      } else {
        // Apply virtual background
        if (!isExtensionActive) {
          // Set up processing pipeline
          localCameraTrack.pipe(processorRef.current).pipe(localCameraTrack.processorDestination);
        }
        
        // Configure background options
        let options = {};
        
        switch (background.type) {
          case 'blur':
            options = {
              type: 'blur',
              blurDegree: 3
            };
            break;
          case 'color':
            options = {
              type: 'color',
              color: background.color
            };
            break;
          case 'image':
            options = {
              type: 'img',
              source: background.imageData
            };
            break;
        }
        
        await processorRef.current.setOptions(options);
        
        if (!isExtensionActive) {
          processorRef.current.enable();
          setIsExtensionActive(true);
        }
      }
      
      setSelectedBackground(background.id);
      toast.success(`Background ${background.name.toLowerCase()} applied`);
      
    } catch (error) {
      console.error('Failed to apply background:', error);
      toast.error('Failed to apply background');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const imageData = e.target.result;
      const newBackground = {
        id: `custom_${Date.now()}`,
        type: 'image',
        name: file.name,
        imageData: imageData,
        preview: imageData
      };
      
      setCustomImages(prev => [...prev, newBackground]);
      toast.success('Custom background added');
    };
    
    reader.readAsDataURL(file);
  };

  const removeCustomImage = (backgroundId) => {
    setCustomImages(prev => prev.filter(bg => bg.id !== backgroundId));
    if (selectedBackground === backgroundId) {
      applyBackground(predefinedBackgrounds[0]); // Reset to 'none'
    }
    toast.success('Background removed');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="card-primary w-full max-w-lg m-4 max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b" style={{borderColor: 'var(--color-border)'}}>
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold" style={{color: 'var(--color-textPrimary)'}}>
              Virtual Backgrounds
            </h3>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-opacity-10 transition-colors"
              style={{color: 'var(--color-textMuted)'}}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto custom-scrollbar" style={{maxHeight: 'calc(80vh - 80px)'}}>
          {/* Predefined backgrounds */}
          <div className="mb-6">
            <h4 className="text-sm font-semibold mb-3" style={{color: 'var(--color-textSecondary)'}}>
              PRESET BACKGROUNDS
            </h4>
            <div className="grid grid-cols-3 gap-3">
              {predefinedBackgrounds.map((background) => (
                <button
                  key={background.id}
                  onClick={() => applyBackground(background)}
                  disabled={loading}
                  className={`relative aspect-video rounded-lg border-2 transition-all overflow-hidden ${
                    selectedBackground === background.id
                      ? 'border-2 shadow-lg scale-105'
                      : 'border-transparent hover:border-opacity-50'
                  }`}
                  style={{
                    borderColor: selectedBackground === background.id ? 'var(--color-accent)' : 'var(--color-border)',
                    background: background.type === 'color' ? background.color : 'var(--color-surface)'
                  }}
                >
                  {/* Background preview */}
                  <div className="w-full h-full flex items-center justify-center">
                    {background.type === 'none' && (
                      <div className="text-center">
                        <X className="w-6 h-6 mx-auto mb-1" style={{color: 'var(--color-textMuted)'}} />
                      </div>
                    )}
                    {background.type === 'blur' && (
                      <div className="text-center">
                        <Circle className="w-6 h-6 mx-auto mb-1 text-white" />
                      </div>
                    )}
                    {background.type === 'color' && (
                      <div className="text-center">
                        <span className="text-2xl">{background.preview}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Selection indicator */}
                  {selectedBackground === background.id && (
                    <div className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{background: 'var(--color-success)'}}>
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                  
                  {/* Loading indicator */}
                  {loading && selectedBackground === background.id && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                      <div className="loading-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Custom backgrounds */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold" style={{color: 'var(--color-textSecondary)'}}>
                CUSTOM BACKGROUNDS
              </h4>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn-primary text-sm px-3 py-1 flex items-center space-x-1"
              >
                <Upload className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {customImages.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed rounded-lg" style={{borderColor: 'var(--color-border)'}}>
                <Image className="w-8 h-8 mx-auto mb-2" style={{color: 'var(--color-textMuted)'}} />
                <p className="text-sm" style={{color: 'var(--color-textMuted)'}}>
                  No custom backgrounds yet
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-sm mt-2 hover:underline"
                  style={{color: 'var(--color-accent)'}}
                >
                  Upload your first background
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {customImages.map((background) => (
                  <div key={background.id} className="relative group">
                    <button
                      onClick={() => applyBackground(background)}
                      disabled={loading}
                      className={`relative w-full aspect-video rounded-lg border-2 transition-all overflow-hidden ${
                        selectedBackground === background.id
                          ? 'border-2 shadow-lg scale-105'
                          : 'border-transparent hover:border-opacity-50'
                      }`}
                      style={{
                        borderColor: selectedBackground === background.id ? 'var(--color-accent)' : 'var(--color-border)'
                      }}
                    >
                      <img
                        src={background.preview}
                        alt={background.name}
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Selection indicator */}
                      {selectedBackground === background.id && (
                        <div className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{background: 'var(--color-success)'}}>
                          <span className="text-white text-xs">✓</span>
                        </div>
                      )}
                      
                      {/* Loading indicator */}
                      {loading && selectedBackground === background.id && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <div className="loading-dots">
                            <span></span>
                            <span></span>
                            <span></span>
                          </div>
                        </div>
                      )}
                    </button>
                    
                    {/* Delete button */}
                    <button
                      onClick={() => removeCustomImage(background.id)}
                      className="absolute top-1 left-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Usage tips */}
          <div className="mt-6 p-3 rounded-lg" style={{background: 'var(--color-surface)'}}>
            <h5 className="text-sm font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>
              Tips for best results:
            </h5>
            <ul className="text-xs space-y-1" style={{color: 'var(--color-textSecondary)'}}>
              <li>• Ensure good lighting on your face</li>
              <li>• Sit against a solid, contrasting background</li>
              <li>• Keep your movements moderate for better tracking</li>
              <li>• Use high-resolution images (1920x1080 recommended)</li>
            </ul>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </div>
    </div>
  );
};

export default VirtualBackgroundComponent;