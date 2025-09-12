import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Luxurious theme configurations
export const themes = {
  dark: {
    name: 'dark',
    colors: {
      // Primary backgrounds
      primary: '#0F0F0F',           // Rich black
      secondary: '#1A1A1A',         // Elegant dark gray
      surface: '#252525',           // Elevated surface
      elevated: '#2D2D2D',          // Card/modal backgrounds
      
      // Accent colors
      accent: '#6366F1',            // Luxurious indigo
      accentHover: '#5B5FE6',       // Accent hover state
      accentLight: '#8B5CF6',       // Purple accent
      gradient: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #EC4899 100%)',
      
      // Status colors
      success: '#10B981',           // Emerald
      warning: '#F59E0B',           // Amber
      error: '#EF4444',             // Red
      info: '#3B82F6',              // Blue
      
      // Text colors
      textPrimary: '#FFFFFF',       // Pure white
      textSecondary: '#D1D5DB',     // Light gray
      textMuted: '#9CA3AF',         // Muted gray
      textDisabled: '#6B7280',      // Disabled gray
      
      // Border colors
      border: '#374151',            // Subtle border
      borderLight: '#4B5563',       // Light border
      borderHeavy: '#6B7280',       // Heavy border
      
      // Chat specific
      messageSent: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
      messageReceived: '#2D2D2D',
      messageHover: '#374151',
      
      // Story colors
      storyRing: 'conic-gradient(from 0deg, #6366F1, #8B5CF6, #EC4899, #F59E0B, #6366F1)',
      
      // Online status
      online: '#10B981',
      offline: '#6B7280',
      
      // Shadows
      shadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
      shadowLight: '0 4px 12px -2px rgba(0, 0, 0, 0.3)',
      shadowHeavy: '0 20px 40px -10px rgba(0, 0, 0, 0.6)',
    }
  },
  light: {
    name: 'light',
    colors: {
      // Primary backgrounds
      primary: '#FFFFFF',           // Pure white
      secondary: '#F9FAFB',         // Off white
      surface: '#F3F4F6',           // Light surface
      elevated: '#FFFFFF',          // Elevated/card backgrounds
      
      // Accent colors
      accent: '#6366F1',            // Luxurious indigo
      accentHover: '#5B5FE6',       // Accent hover state
      accentLight: '#8B5CF6',       // Purple accent
      gradient: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #EC4899 100%)',
      
      // Status colors
      success: '#059669',           // Emerald dark
      warning: '#D97706',           // Amber dark
      error: '#DC2626',             // Red dark
      info: '#2563EB',              // Blue dark
      
      // Text colors
      textPrimary: '#111827',       // Rich black
      textSecondary: '#374151',     // Dark gray
      textMuted: '#6B7280',         // Muted gray
      textDisabled: '#9CA3AF',      // Disabled gray
      
      // Border colors
      border: '#E5E7EB',            // Light border
      borderLight: '#F3F4F6',       // Very light border
      borderHeavy: '#D1D5DB',       // Heavy border
      
      // Chat specific
      messageSent: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
      messageReceived: '#F3F4F6',
      messageHover: '#E5E7EB',
      
      // Story colors
      storyRing: 'conic-gradient(from 0deg, #6366F1, #8B5CF6, #EC4899, #F59E0B, #6366F1)',
      
      // Online status
      online: '#059669',
      offline: '#6B7280',
      
      // Shadows
      shadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
      shadowLight: '0 4px 12px -2px rgba(0, 0, 0, 0.08)',
      shadowHeavy: '0 20px 40px -10px rgba(0, 0, 0, 0.15)',
    }
  }
};

export const ThemeProvider = ({ children }) => {
  // Default to dark theme
  const [currentTheme, setCurrentTheme] = useState('dark');

  useEffect(() => {
    // Check localStorage for saved theme preference
    const savedTheme = localStorage.getItem('chatapp-theme');
    if (savedTheme && themes[savedTheme]) {
      setCurrentTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    // Apply theme CSS variables to document root
    const theme = themes[currentTheme];
    const root = document.documentElement;
    
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(`--color-${key}`, value);
    });
    
    // Add theme class to body
    document.body.className = `theme-${currentTheme}`;
    
    // Update meta theme-color for PWA
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.content = theme.colors.accent;
    }
    
    // Save to localStorage
    localStorage.setItem('chatapp-theme', currentTheme);
  }, [currentTheme]);

  const toggleTheme = () => {
    setCurrentTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const setTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
    }
  };

  const value = {
    currentTheme,
    theme: themes[currentTheme],
    toggleTheme,
    setTheme,
    isDark: currentTheme === 'dark',
    isLight: currentTheme === 'light'
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};