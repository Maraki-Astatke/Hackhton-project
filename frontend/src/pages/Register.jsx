// src/pages/Register.jsx
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faLock, faEnvelope, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import AuthHeader from '../components/layout/AuthHeader';
import React from 'react';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    role: 'participant'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    const { confirmPassword, ...registerData } = formData;
    const result = await register(registerData);
    
    if (result.success) {
      // Check if organizer needs approval
      if (result.needsApproval) {
        setSuccess(result.message || 'Registration successful! Your organizer account is pending admin approval.');
        // Wait a bit then navigate
        setTimeout(() => {
          navigate('/dashboard');
        }, 3000);
      } else {
        navigate('/dashboard');
      }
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

          {/* Right Panel - Register Form Section (full width on mobile, 2/3 width on desktop) */}
          <div className="w-full lg:w-2/3 p-6 sm:p-8 lg:p-12 flex flex-col justify-center relative bg-white dark:bg-gray-800 rounded-2xl lg:rounded-none lg:rounded-r-3xl">
            <div className="relative z-10">
              {/* Title: Create an Account */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl text-center mb-6 sm:mb-8 lg:mb-12 tracking-tight italic" style={{ fontFamily: "'Great Vibes', cursive", fontWeight: 400, textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' }}>
                <span className="text-black dark:text-white">Create an </span>
                <span className="text-[#0999B3] dark:text-[#0bb8d4]">Account</span>
              </h1>

              {/* Error Message */}
              {error && (
                <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl text-center text-sm">
                  {error}
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400 px-4 py-3 rounded-xl text-center text-sm">
                  {success}
                </div>
              )}

              {/* Organizer Approval Notice */}
              {formData.role === 'organizer' && (
                <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 px-4 py-3 rounded-xl text-sm">
                  <p className="font-semibold mb-1">📋 Organizer Account Notice</p>
                  <p className="text-xs">Your organizer account will require admin approval before you can create hackathons. You'll be notified once your account is approved.</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-6">
                {/* Email Address */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faEnvelope} 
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
                    placeholder="Email Address"
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400 shadow-sm"
                  />
                </div>

                {/* Username */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faUser} 
                    className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 text-base sm:text-lg z-10" 
                  />
                  <input 
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Username"
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400 shadow-sm"
                  />
                </div>

                {/* I am a... Role Selector */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faUser} 
                    className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-base sm:text-lg z-10 pointer-events-none" 
                  />
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium shadow-sm appearance-none"
                  >
                    <option value="participant">I am a... Participant</option>
                    <option value="organizer">I am a... Organizer</option>
                    <option value="judge">I am a... Judge</option>
                    <option value="mentor">I am a... Mentor</option>
                    <option value="sponsor">I am a... Sponsor</option>
                  </select>
                </div>

                {/* Password */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faLock} 
                    className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 text-base sm:text-lg z-10" 
                  />
                  <input 
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Password"
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400 shadow-sm"
                  />
                </div>

                {/* Confirm Password */}
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faLock} 
                    className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 text-base sm:text-lg z-10" 
                  />
                  <input 
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm Password"
                    className="w-full py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl text-sm sm:text-base bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white dark:focus:bg-gray-600 focus:shadow-md focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400 shadow-sm"
                  />
                </div>

                {/* Create Account Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#0999B3] text-white border-none py-3 sm:py-4 px-6 sm:px-8 rounded-lg sm:rounded-xl text-sm sm:text-base font-bold uppercase tracking-wider cursor-pointer transition-all duration-300 mt-2 relative overflow-hidden hover:bg-[#087692] hover:shadow-lg hover:shadow-[#0999B3]/30 disabled:opacity-70 disabled:cursor-not-allowed shadow-md shadow-[#0999B3]/20"
                >
                  <span className="relative z-10 flex items-center justify-center">
                    {loading ? (
                      <>
                        <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        CREATING...
                      </>
                    ) : (
                      'CREATE ACCOUNT'
                    )}
                  </span>
                </button>

                {/* Sign In Link */}
                <div className="text-center mt-4 sm:mt-6">
                  <Link 
                    to="/login" 
                    className="text-gray-600 dark:text-gray-400 hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-colors duration-300 text-xs sm:text-sm inline-flex items-center gap-1"
                  >
                    Already have an account? Sign In <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                  </Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
