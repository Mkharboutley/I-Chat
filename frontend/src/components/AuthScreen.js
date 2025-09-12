import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';
import { Eye, EyeOff, Mail, User, Lock, MessageCircle, Moon, Sun } from 'lucide-react';

const AuthScreen = () => {
  const { login, register } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let result;
      if (isLogin) {
        result = await login(formData.email, formData.password);
      } else {
        result = await register(formData.name, formData.email, formData.password);
      }

      if (result.success) {
        toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative" style={{
      background: isDark 
        ? 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #252525 100%)' 
        : 'linear-gradient(135deg, #F9FAFB 0%, #FFFFFF 50%, #F3F4F6 100%)'
    }}>
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 z-10">
        <button
          onClick={toggleTheme}
          className="p-3 rounded-full transition-all duration-300 backdrop-blur-lg"
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-textPrimary)'
          }}
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Logo/Icon */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div 
              className="w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl backdrop-blur-xl"
              style={{
                background: 'var(--color-gradient)',
                boxShadow: 'var(--color-shadowHeavy)'
              }}
            >
              <MessageCircle className="w-10 h-10 text-white" />
            </div>
            <div className="absolute -inset-1 rounded-3xl opacity-20 blur-xl" style={{background: 'var(--color-gradient)'}}></div>
          </div>
        </div>
        
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold tracking-tight gradient-text mb-3">
            {isLogin ? 'Welcome back' : 'Join ChatApp'}
          </h2>
          <p className="text-lg" style={{color: 'var(--color-textSecondary)'}}>
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="font-semibold transition-colors hover:opacity-80"
              style={{color: 'var(--color-accent)'}}
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="card-primary p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className="h-5 w-5" style={{color: 'var(--color-textMuted)'}} />
                  </div>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required={!isLogin}
                    value={formData.name}
                    onChange={handleInputChange}
                    className="input-primary w-full pl-12 pr-4 py-4"
                    placeholder="Enter your full name"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5" style={{color: 'var(--color-textMuted)'}} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="input-primary w-full pl-12 pr-4 py-4"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold mb-2" style={{color: 'var(--color-textPrimary)'}}>
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5" style={{color: 'var(--color-textMuted)'}} />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  className="input-primary w-full pl-12 pr-12 py-4"
                  placeholder="Enter your password"
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center transition-colors"
                  style={{color: 'var(--color-textMuted)'}}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 hover:opacity-70" />
                  ) : (
                    <Eye className="h-5 w-5 hover:opacity-70" />
                  )}
                </button>
              </div>
              {!isLogin && (
                <p className="mt-2 text-xs" style={{color: 'var(--color-textMuted)'}}>
                  Password must be at least 6 characters long
                </p>
              )}
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-4 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="loading-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                    <span>{isLogin ? 'Signing in...' : 'Creating account...'}</span>
                  </div>
                ) : (
                  <span>{isLogin ? 'Sign in' : 'Create account'}</span>
                )}
              </button>
            </div>
          </form>

          {/* Features Preview */}
          <div className="mt-8 pt-6" style={{borderTop: '1px solid var(--color-border)'}}>
            <p className="text-center text-xs mb-4" style={{color: 'var(--color-textMuted)'}}>What you'll get:</p>
            <div className="grid grid-cols-2 gap-6">
              <div className="text-center">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3"
                  style={{background: 'var(--color-surface)', border: '1px solid var(--color-border)'}}
                >
                  <MessageCircle className="w-6 h-6" style={{color: 'var(--color-accent)'}} />
                </div>
                <p className="text-sm font-medium" style={{color: 'var(--color-textPrimary)'}}>Instant Messages</p>
                <p className="text-xs" style={{color: 'var(--color-textMuted)'}}>Real-time chat</p>
              </div>
              <div className="text-center">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3"
                  style={{background: 'var(--color-surface)', border: '1px solid var(--color-border)'}}
                >
                  <svg className="w-6 h-6" style={{color: 'var(--color-accentLight)'}} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-sm font-medium" style={{color: 'var(--color-textPrimary)'}}>Video Calls</p>
                <p className="text-xs" style={{color: 'var(--color-textMuted)'}}>HD quality</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;