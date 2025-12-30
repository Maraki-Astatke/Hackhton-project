// src/pages/Login.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faLock, faArrowRight, faEnvelope } from '@fortawesome/free-solid-svg-icons';
import AuthHeader from '../components/layout/AuthHeader';
import React from 'react';

export default function Login() {
  const [formData, setFormData] = useState({ 
    email: '', 
    password: '' 
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  // Load remembered email on component mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setFormData(prev => ({ ...prev, email: rememberedEmail }));
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    const inputs = document.querySelectorAll('input[type="email"], input[type="password"]');
    const shapes = document.querySelectorAll('[class*="animate-float"]');

    const handleFocus = () => {
      shapes.forEach(shape => {
        shape.style.animationPlayState = 'paused';
      });
    };

    const handleBlur = () => {
      shapes.forEach(shape => {
        shape.style.animationPlayState = 'running';
      });
    };

    inputs.forEach(input => {
      input.addEventListener('focus', handleFocus);
      input.addEventListener('blur', handleBlur);
    });

    return () => {
      inputs.forEach(input => {
        input.removeEventListener('focus', handleFocus);
        input.removeEventListener('blur', handleBlur);
      });
    };
  }, []);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setFormData({
      ...formData,
      [e.target.name]: newValue
    });
    
    // If remember me is checked and user is typing email, save it
    if (rememberMe && e.target.name === 'email') {
      localStorage.setItem('rememberedEmail', newValue);
    }
  };

  const handleRememberMeChange = (e) => {
    const isChecked = e.target.checked;
    setRememberMe(isChecked);
    
    if (isChecked) {
      // Save email to localStorage when checked
      localStorage.setItem('rememberedEmail', formData.email);
    } else {
      // Remove email from localStorage when unchecked
      localStorage.removeItem('rememberedEmail');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(formData);
    
    if (result.success) {
      // Handle remember me functionality
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', formData.email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      
      navigate('/dashboard'); // Redirect to dashboard after login
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-3 sm:p-5 pt-24 md:pt-26" style={{ fontFamily: 'Inter, sans-serif' }}>
      <AuthHeader />
      <div className="w-full max-w-5xl flex justify-center items-center md:mt-6 lg:mt-8">
        <div className="bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col lg:flex-row w-full max-w-5xl min-h-[500px] sm:min-h-[600px] overflow-hidden shadow-[0_25px_50px_rgba(9,153,179,0.15)] dark:shadow-[0_25px_50px_rgba(0,0,0,0.5)] border border-gray-100/50 dark:border-gray-700" style={{ boxShadow: '0 0 40px rgba(9, 153, 179, 0.2)' }}>
          {/* Left Panel - Decorative Section (hidden on mobile, 1/3 width on desktop) */}
          <div className="hidden lg:block lg:w-1/3 bg-gradient-to-b from-[#0bb8d4] to-[#077a96] relative overflow-hidden rounded-l-3xl">
            {/* Decorative Circles */}
            <div className="absolute w-64 h-64 bg-[#0bb8d4]/40 rounded-full -top-16 -left-16"></div>
            <div className="absolute w-48 h-48 bg-[#0bb8d4]/30 rounded-full top-32 -right-12"></div>
            <div className="absolute w-56 h-56 bg-[#0bb8d4]/35 rounded-full bottom-20 left-8"></div>
            <div className="absolute w-40 h-40 bg-[#0bb8d4]/25 rounded-full top-48 right-16"></div>
          </div>

          {/* Right Panel - Login Form Section (full width on mobile, 2/3 width on desktop) */}
          <div className="w-full lg:w-2/3 p-6 sm:p-8 lg:p-12 flex flex-col justify-center relative bg-white dark:bg-gray-800 rounded-2xl lg:rounded-none lg:rounded-r-3xl">
            <div className="relative z-10">
              {/* Title: Login */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl text-center mb-6 sm:mb-8 lg:mb-12 tracking-tight italic" style={{ fontFamily: "'Great Vibes', cursive", fontWeight: 400, textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' }}>
                <span className="text-black dark:text-white">Login</span>
              </h1>

              {/* Error Message */}
              {error && (
                <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl text-center text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-6">
                {/* Username/Email Input */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faUser} 
                    className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 text-base sm:text-lg z-10" 
                  />
                  <input 
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Email"
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400 shadow-sm"
                  />
                </div>

                {/* Password Input */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faLock} 
                    className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 text-base sm:text-lg z-10" 
                  />
                  <input 
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Password"
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400 shadow-sm"
                  />
                </div>

                {/* Remember Me Checkbox - Hidden but functional */}
                <div className="hidden">
                  <label className="flex items-center gap-3 text-gray-600 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={rememberMe}
                      onChange={handleRememberMeChange}
                      className="w-5 h-5 text-[#0999B3] border-gray-300 rounded focus:ring-[#0999B3] cursor-pointer" 
                    />
                    Remember me
                  </label>
                </div>

                {/* Login Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#0999B3] text-white border-none py-3 sm:py-4 px-6 sm:px-8 rounded-lg sm:rounded-xl text-sm sm:text-base font-bold uppercase tracking-wider cursor-pointer transition-all duration-300 mt-2 relative overflow-hidden hover:bg-[#087692] hover:shadow-lg hover:shadow-[#0999B3]/30 disabled:opacity-70 disabled:cursor-not-allowed shadow-md shadow-[#0999B3]/20"
                >
                  <span className="relative z-10 flex items-center justify-center">
                    {loading ? (
                      <>
                        <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        LOGIN...
                      </>
                    ) : (
                      'LOGIN'
                    )}
                  </span>
                </button>

                {/* Links Section */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0 mt-4">
                  <Link 
                    to="/register" 
                    className="text-[#0999B3] dark:text-[#0bb8d4] hover:text-[#087692] dark:hover:text-[#0999B3] transition-colors duration-300 text-xs sm:text-sm inline-flex items-center gap-1"
                  >
                    Create Your Account <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                  </Link>
                  <Link 
                    to="/forgot-password" 
                    className="text-gray-600 dark:text-gray-400 hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-colors duration-300 text-xs sm:text-sm"
                  >
                    Forgot Username Password?
                  </Link>
                </div>
              </form>

              {/* Social Login Divider - Keep but make it subtle */}
              <div className="mt-6 sm:mt-10">
                <div className="relative flex items-center justify-center">
                  <div className="flex-1 border-t border-gray-200 dark:border-gray-600"></div>
                  <span className="px-4 sm:px-6 text-gray-500 dark:text-gray-400 text-xs sm:text-sm bg-white dark:bg-gray-800">Or continue with</span>
                  <div className="flex-1 border-t border-gray-200 dark:border-gray-600"></div>
                </div>
                
                <div className="grid grid-cols-2 gap-3 sm:gap-4 mt-4 sm:mt-6">
                  <button 
                    type="button"
                    onClick={() => window.location.href = 'http://localhost:3004/api/auth/github'}
                    className="flex items-center justify-center gap-2 sm:gap-3 py-2.5 sm:py-3 px-3 sm:px-4 border border-gray-300 dark:border-gray-600 rounded-lg sm:rounded-xl text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:border-[#0999B3] dark:hover:border-[#0bb8d4] hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-all duration-300 text-xs sm:text-sm cursor-pointer"
                  >
                    <span className="text-base sm:text-lg">🔗</span>
                    <span className="font-semibold">GitHub</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => window.location.href = 'http://localhost:3004/api/auth/google'}
                    className="flex items-center justify-center gap-2 sm:gap-3 py-2.5 sm:py-3 px-3 sm:px-4 border border-gray-300 dark:border-gray-600 rounded-lg sm:rounded-xl text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:border-[#0999B3] dark:hover:border-[#0bb8d4] hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-all duration-300 text-xs sm:text-sm cursor-pointer"
                  >
                    <span className="text-base sm:text-lg">🔍</span>
                    <span className="font-semibold">Google</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
