import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { 
  X, 
  Languages, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Settings, 
  Download,
  Copy,
  Trash2,
  Globe
} from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Emergent LLM integration for real-time translation
const EMERGENT_LLM_KEY = 'sk-emergent-266E22dD9BaA204934';

const TranslationComponent = ({ channelName, onClose }) => {
  const { isDark } = useTheme();
  const { user } = useAuth();
  
  // Translation settings
  const [isTranslationEnabled, setIsTranslationEnabled] = useState(false);
  const [sourceLanguage, setSourceLanguage] = useState('en');
  const [targetLanguage, setTargetLanguage] = useState('es');
  const [autoDetectLanguage, setAutoDetectLanguage] = useState(true);
  
  // Speech recognition and synthesis
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [synthesisSupported, setSynthesisSupported] = useState(false);
  
  // Translation history and live captions
  const [translations, setTranslations] = useState([]);
  const [liveCaption, setLiveCaption] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Settings
  const [showSettings, setShowSettings] = useState(false);
  const [translationQuality, setTranslationQuality] = useState('high');
  const [enableCaptions, setEnableCaptions] = useState(true);
  const [captionPosition, setCaptionPosition] = useState('bottom');
  
  const recognitionRef = useRef(null);
  const synthesisRef = useRef(null);
  const translationIntervalRef = useRef(null);

  // Supported languages
  const supportedLanguages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸' },
    { code: 'fr', name: 'French', flag: '🇫🇷' },
    { code: 'de', name: 'German', flag: '🇩🇪' },
    { code: 'it', name: 'Italian', flag: '🇮🇹' },
    { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
    { code: 'ru', name: 'Russian', flag: '🇷🇺' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
    { code: 'ko', name: 'Korean', flag: '🇰🇷' },
    { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
    { code: 'th', name: 'Thai', flag: '🇹🇭' },
    { code: 'vi', name: 'Vietnamese', flag: '🇻🇳' },
    { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
    { code: 'sv', name: 'Swedish', flag: '🇸🇪' }
  ];

  // Initialize speech recognition and synthesis
  useEffect(() => {
    // Check browser support
    const recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const synthesis = window.speechSynthesis;
    
    setRecognitionSupported(!!recognition);
    setSynthesisSupported(!!synthesis);
    
    if (recognition) {
      recognitionRef.current = new recognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = sourceLanguage === 'auto' ? 'en-US' : `${sourceLanguage}-US`;
      
      recognitionRef.current.onstart = () => {
        setIsListening(true);
        console.log('🎤 Speech recognition started');
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
        console.log('🎤 Speech recognition ended');
      };
      
      recognitionRef.current.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        
        if (finalTranscript) {
          handleSpeechTranslation(finalTranscript);
        }
        
        if (enableCaptions) {
          setLiveCaption(finalTranscript || interimTranscript);
        }
      };
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        toast.error('Speech recognition error: ' + event.error);
      };
    }
    
    if (synthesis) {
      synthesisRef.current = synthesis;
    }
    
    return () => {
      if (recognitionRef.current && isListening) {
        recognitionRef.current.stop();
      }
      if (translationIntervalRef.current) {
        clearInterval(translationIntervalRef.current);
      }
    };
  }, [sourceLanguage, enableCaptions, isListening]);

  // Handle speech translation using Emergent LLM
  const handleSpeechTranslation = async (text) => {
    if (!text.trim() || !isTranslationEnabled) return;
    
    try {
      const translatedText = await translateText(text, sourceLanguage, targetLanguage);
      
      const newTranslation = {
        id: Date.now(),
        original: text,
        translated: translatedText,
        sourceLanguage,
        targetLanguage,
        timestamp: new Date(),
        type: 'speech'
      };
      
      setTranslations(prev => [newTranslation, ...prev.slice(0, 49)]); // Keep last 50
      
      // Text-to-speech for translated text
      if (isSpeaking && synthesisSupported) {
        speakText(translatedText, targetLanguage);
      }
      
    } catch (error) {
      console.error('Translation failed:', error);
      toast.error('Translation failed');
    }
  };

  // Translate text using Emergent LLM
  const translateText = async (text, sourceLang, targetLang) => {
    try {
      // Use Emergent LLM for translation
      const response = await fetch('https://api.emergentmethods.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${EMERGENT_LLM_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `You are a professional translator. Translate the following text from ${getLanguageName(sourceLang)} to ${getLanguageName(targetLang)}. Provide only the translation, no explanations.`
            },
            {
              role: 'user',
              content: text
            }
          ],
          max_tokens: 500,
          temperature: 0.1
        })
      });
      
      if (!response.ok) {
        throw new Error('Translation API failed');
      }
      
      const data = await response.json();
      return data.choices[0].message.content.trim();
      
    } catch (error) {
      console.error('Translation error:', error);
      throw error;
    }
  };

  // Text-to-speech
  const speakText = (text, language) => {
    if (!synthesisSupported || !text) return;
    
    try {
      // Cancel any ongoing speech
      synthesisRef.current.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'auto' ? 'en-US' : `${language}-US`;
      utterance.rate = 0.9;
      utterance.volume = 0.8;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      synthesisRef.current.speak(utterance);
      
    } catch (error) {
      console.error('Text-to-speech error:', error);
      setIsSpeaking(false);
    }
  };

  // Get language name from code
  const getLanguageName = (code) => {
    const lang = supportedLanguages.find(l => l.code === code);
    return lang ? lang.name : code.toUpperCase();
  };

  // Toggle speech recognition
  const toggleListening = () => {
    if (!recognitionSupported) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }
    
    try {
      if (isListening) {
        recognitionRef.current.stop();
      } else {
        recognitionRef.current.start();
      }
    } catch (error) {
      console.error('Recognition toggle error:', error);
      toast.error('Failed to toggle speech recognition');
    }
  };

  // Toggle translation
  const toggleTranslation = async () => {
    setLoading(true);
    
    try {
      if (!isTranslationEnabled) {
        // Enable translation
        await axios.post(`${API}/enable-translation/${channelName}`, {
          source_language: sourceLanguage,
          target_languages: [targetLanguage],
          enable_transcription: enableCaptions
        });
        
        setIsTranslationEnabled(true);
        toast.success('Real-time translation enabled');
        
        // Start speech recognition if supported
        if (recognitionSupported && !isListening) {
          setTimeout(() => {
            toggleListening();
          }, 1000);
        }
      } else {
        // Disable translation
        setIsTranslationEnabled(false);
        if (isListening) {
          recognitionRef.current.stop();
        }
        toast.success('Translation disabled');
      }
    } catch (error) {
      console.error('Toggle translation failed:', error);
      toast.error('Failed to toggle translation');
    } finally {
      setLoading(false);
    }
  };

  // Copy translation to clipboard
  const copyTranslation = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Copied to clipboard');
    }).catch(() => {
      toast.error('Failed to copy');
    });
  };

  // Export translations
  const exportTranslations = () => {
    const data = translations.map(t => ({
      timestamp: t.timestamp.toISOString(),
      original: t.original,
      translated: t.translated,
      sourceLanguage: getLanguageName(t.sourceLanguage),
      targetLanguage: getLanguageName(t.targetLanguage)
    }));
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translations_${channelName}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success('Translations exported');
  };

  // Clear translations
  const clearTranslations = () => {
    setTranslations([]);
    setLiveCaption('');
    toast.success('Translations cleared');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="card-primary w-full max-w-2xl m-4 max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b" style={{borderColor: 'var(--color-border)'}}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{background: 'var(--color-gradient)'}}
              >
                <Languages className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold" style={{color: 'var(--color-textPrimary)'}}>
                  Real-time Translation
                </h3>
                <p className="text-sm" style={{color: 'var(--color-textSecondary)'}}>
                  Powered by AI • {translations.length} translations
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-full hover:bg-opacity-10 transition-colors"
                style={{color: 'var(--color-textMuted)'}}
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-opacity-10 transition-colors"
                style={{color: 'var(--color-textMuted)'}}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-hidden">
          {showSettings ? (
            /* Settings Panel */
            <div className="p-4 space-y-4 overflow-y-auto custom-scrollbar" style={{maxHeight: 'calc(85vh - 140px)'}}>
              <h4 className="font-semibold" style={{color: 'var(--color-textPrimary)'}}>
                Translation Settings
              </h4>
              
              {/* Language selection */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--color-textSecondary)'}}>
                    From Language
                  </label>
                  <select
                    value={sourceLanguage}
                    onChange={(e) => setSourceLanguage(e.target.value)}
                    className="input-primary w-full"
                  >
                    <option value="auto">Auto-detect</option>
                    {supportedLanguages.map(lang => (
                      <option key={lang.code} value={lang.code}>
                        {lang.flag} {lang.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--color-textSecondary)'}}>
                    To Language
                  </label>
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="input-primary w-full"
                  >
                    {supportedLanguages.map(lang => (
                      <option key={lang.code} value={lang.code}>
                        {lang.flag} {lang.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* Quality settings */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{color: 'var(--color-textSecondary)'}}>
                  Translation Quality
                </label>
                <select
                  value={translationQuality}
                  onChange={(e) => setTranslationQuality(e.target.value)}
                  className="input-primary w-full"
                >
                  <option value="fast">Fast (Lower accuracy)</option>
                  <option value="high">High (Better accuracy)</option>
                  <option value="premium">Premium (Best accuracy)</option>
                </select>
              </div>
              
              {/* Caption settings */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium" style={{color: 'var(--color-textSecondary)'}}>
                    Live Captions
                  </label>
                  <button
                    onClick={() => setEnableCaptions(!enableCaptions)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      enableCaptions ? 'bg-green-500' : 'bg-gray-400'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      enableCaptions ? 'transform translate-x-7' : 'transform translate-x-1'
                    }`} />
                  </button>
                </div>
                
                {enableCaptions && (
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{color: 'var(--color-textSecondary)'}}>
                      Caption Position
                    </label>
                    <select
                      value={captionPosition}
                      onChange={(e) => setCaptionPosition(e.target.value)}
                      className="input-primary w-full"
                    >
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="overlay">Overlay</option>
                    </select>
                  </div>
                )}
              </div>
              
              {/* Browser support info */}
              <div className="p-3 rounded-lg" style={{background: 'var(--color-surface)'}}>
                <h5 className="text-sm font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>
                  Browser Support
                </h5>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${recognitionSupported ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span style={{color: 'var(--color-textSecondary)'}}>Speech Recognition</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${synthesisSupported ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span style={{color: 'var(--color-textSecondary)'}}>Text-to-Speech</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Translation Interface */
            <div className="h-full flex flex-col">
              {/* Control bar */}
              <div className="p-4 border-b" style={{borderColor: 'var(--color-border)'}}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {/* Translation toggle */}
                    <button
                      onClick={toggleTranslation}
                      disabled={loading}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 ${
                        isTranslationEnabled
                          ? 'bg-green-500 hover:bg-green-600 text-white'
                          : 'btn-primary'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                      <span>{loading ? 'Loading...' : isTranslationEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                    
                    {/* Language display */}
                    <div className="flex items-center space-x-2 text-sm" style={{color: 'var(--color-textSecondary)'}}>
                      <span>{getLanguageName(sourceLanguage)}</span>
                      <span>→</span>
                      <span>{getLanguageName(targetLanguage)}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {/* Speech recognition toggle */}
                    <button
                      onClick={toggleListening}
                      disabled={!recognitionSupported || !isTranslationEnabled}
                      className={`p-2 rounded-full transition-colors ${
                        isListening
                          ? 'bg-red-500 hover:bg-red-600 text-white'
                          : 'bg-gray-500 hover:bg-gray-600 text-white'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    
                    {/* Speaker toggle */}
                    <button
                      onClick={() => setIsSpeaking(!isSpeaking)}
                      disabled={!synthesisSupported}
                      className={`p-2 rounded-full transition-colors ${
                        isSpeaking
                          ? 'bg-blue-500 hover:bg-blue-600 text-white'
                          : 'bg-gray-500 hover:bg-gray-600 text-white'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isSpeaking ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                    
                    {/* Export */}
                    <button
                      onClick={exportTranslations}
                      disabled={translations.length === 0}
                      className="p-2 rounded-full bg-gray-500 hover:bg-gray-600 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    
                    {/* Clear */}
                    <button
                      onClick={clearTranslations}
                      disabled={translations.length === 0}
                      className="p-2 rounded-full bg-gray-500 hover:bg-gray-600 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Live caption */}
              {enableCaptions && liveCaption && (
                <div className="p-3 border-b" style={{borderColor: 'var(--color-border)', background: 'var(--color-surface)'}}>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-sm font-medium" style={{color: 'var(--color-textPrimary)'}}>
                      Live: {liveCaption}
                    </span>
                  </div>
                </div>
              )}
              
              {/* Translation history */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
                {translations.length === 0 ? (
                  <div className="text-center py-12">
                    <Languages className="w-16 h-16 mx-auto mb-4" style={{color: 'var(--color-textMuted)'}} />
                    <h4 className="text-lg font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>
                      Ready for Translation
                    </h4>
                    <p style={{color: 'var(--color-textSecondary)'}}>
                      {!isTranslationEnabled 
                        ? 'Enable translation to start'
                        : recognitionSupported 
                          ? 'Start speaking or click the microphone'
                          : 'Type messages to see translations here'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {translations.map((translation) => (
                      <div key={translation.id} className="card-primary p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 space-y-2">
                            {/* Original text */}
                            <div>
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="text-xs font-medium px-2 py-1 rounded" style={{
                                  background: 'var(--color-surface)',
                                  color: 'var(--color-textSecondary)'
                                }}>
                                  {getLanguageName(translation.sourceLanguage)}
                                </span>
                                <span className="text-xs" style={{color: 'var(--color-textMuted)'}}>
                                  {translation.timestamp.toLocaleTimeString()}
                                </span>
                              </div>
                              <p style={{color: 'var(--color-textPrimary)'}}>{translation.original}</p>
                            </div>
                            
                            {/* Translated text */}
                            <div>
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="text-xs font-medium px-2 py-1 rounded" style={{
                                  background: 'var(--color-accent)',
                                  color: 'white'
                                }}>
                                  {getLanguageName(translation.targetLanguage)}
                                </span>
                              </div>
                              <p className="font-medium" style={{color: 'var(--color-textPrimary)'}}>
                                {translation.translated}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex flex-col space-y-1 ml-3">
                            <button
                              onClick={() => copyTranslation(translation.translated)}
                              className="p-1 rounded hover:bg-opacity-10 transition-colors"
                              style={{color: 'var(--color-textMuted)'}}
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => speakText(translation.translated, translation.targetLanguage)}
                              disabled={!synthesisSupported}
                              className="p-1 rounded hover:bg-opacity-10 transition-colors disabled:opacity-50"
                              style={{color: 'var(--color-textMuted)'}}
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TranslationComponent;