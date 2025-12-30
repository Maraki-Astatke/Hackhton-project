// src/pages/ForgotPassword.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faArrowRight, faArrowLeft, faCheckCircle } from '@fortawesome/free-solid-svg-icons';
import { authAPI } from '../services/api';
import AuthHeader from '../components/layout/AuthHeader';
import React from 'react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.forgotPassword(email);
      setSuccess(true);
      
      // In development, show the reset URL if provided
      if (response.data.resetUrl) {
        console.log('Reset URL (DEV):', response.data.resetUrl);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-5 font-inter">
        <AuthHeader />
        <div className="w-full max-w-md">
          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl p-10 text-center border border-gray-100/50 dark:border-gray-700">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <FontAwesomeIcon icon={faCheckCircle} className="text-green-600 dark:text-green-400 text-4xl" />
            </div>
            <h1 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white font-atrievica">
              Check Your Email
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
              If an account with <strong className="text-gray-900 dark:text-white">{email}</strong> exists, we've sent you a password reset link. Please check your email and follow the instructions.
            </p>
            <div className="space-y-4">
              <button
                onClick={() => navigate('/login')}
                className="w-full bg-gradient-to-r from-[#0999B3] to-[#087692] text-white border-none py-4 px-6 rounded-2xl text-lg font-bold uppercase tracking-wider cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl hover:shadow-[#0999B3]/25"
              >
                <span className="flex items-center justify-center gap-3">
                  <FontAwesomeIcon icon={faArrowLeft} />
                  Back to Login
                </span>
              </button>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Didn't receive the email? Check your spam folder or{' '}
                <button
                  onClick={() => {
                    setSuccess(false);
                    setEmail('');
                  }}
                  className="text-[#0999B3] dark:text-[#0bb8d4] hover:text-[#087692] dark:hover:text-[#0999B3] font-semibold"
                >
                  try again
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-5 font-inter">
      <AuthHeader />
      <div className="w-full max-w-6xl flex justify-center items-center">
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl flex w-full max-w-6xl min-h-[600px] overflow-hidden shadow-[0_25px_50px_rgba(9,153,179,0.15)] dark:shadow-[0_25px_50px_rgba(0,0,0,0.5)] border border-gray-100/50 dark:border-gray-700">
          {/* Decorative Left Section */}
          <div className="flex-1 bg-gradient-to-br from-[#0999B3] via-[#0bb8d4] to-[#077a96] relative overflow-hidden flex items-center justify-center rounded-l-3xl">
            <div className="absolute w-80 h-64 bg-gradient-to-br from-[#0999B3]/90 to-[#0bb8d4]/80 rounded-[60%_40%_70%_30%] -top-12 -left-16 rotate-[-15deg] opacity-90 animate-float-1 shadow-2xl"></div>
            <div className="absolute w-64 h-52 bg-gradient-to-br from-[#0bb8d4]/80 to-[#077a96]/90 rounded-[50%_60%_40%_70%] top-20 -right-16 rotate-[25deg] opacity-90 animate-float-2 shadow-xl"></div>
            <div className="absolute w-48 h-40 bg-gradient-to-br from-[#0999B3]/80 to-[#077a96]/80 rounded-[70%_30%_60%_40%] -bottom-12 left-8 rotate-[45deg] opacity-90 animate-float-3 shadow-lg"></div>
            
            <div className="relative z-10 text-center text-white px-12">
              <h2 className="text-5xl font-bold mb-6 font-atrievica tracking-wide">
                Reset Password
              </h2>
              <p className="text-white/80 text-xl leading-relaxed max-w-md">
                Enter your email address and we'll send you a link to reset your password
              </p>
            </div>
          </div>

          {/* Form Section */}
          <div className="flex-[1.5] p-14 flex flex-col justify-center relative bg-white dark:bg-gray-800">
            <div className="absolute top-0 right-0 w-40 h-40 bg-[#0999B3]/5 dark:bg-[#0999B3]/10 rounded-full -translate-y-20 translate-x-20"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#0999B3]/5 dark:bg-[#0999B3]/10 rounded-full translate-y-16 -translate-x-16"></div>

            <div className="relative z-10">
              <h1 className="text-6xl font-bold text-center mb-14 tracking-tight font-atrievica">
                <span className="bg-gradient-to-r from-[#0999B3] to-[#087692] dark:from-[#0bb8d4] dark:to-[#0999B3] bg-clip-text text-transparent">
                  Forgot Password?
                </span>
              </h1>

              {error && (
                <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-10">
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faEnvelope} 
                    className="absolute left-6 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 text-xl z-10 transition-colors duration-300 group-focus-within:text-[#0999B3] dark:group-focus-within:text-[#0bb8d4]" 
                  />
                  <input 
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full py-6 pl-16 pr-8 border-2 border-gray-200 dark:border-gray-600 rounded-2xl text-lg bg-gray-50/50 dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-300 outline-none focus:border-[#0999B3] dark:focus:border-[#0bb8d4] focus:bg-white dark:focus:bg-gray-600 focus:shadow-lg focus:shadow-[#0999B3]/10 dark:focus:shadow-[#0bb8d4]/10 font-medium placeholder-gray-400 dark:placeholder-gray-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group bg-gradient-to-r from-[#0999B3] to-[#087692] text-white border-none py-6 px-10 rounded-2xl text-xl font-bold uppercase tracking-wider cursor-pointer transition-all duration-300 mt-6 relative overflow-hidden hover:-translate-y-1 hover:scale-105 hover:shadow-2xl hover:shadow-[#0999B3]/25 active:translate-y-0 active:scale-100 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
                >
                  <span className="relative z-10 flex items-center justify-center gap-4">
                    {loading ? (
                      <>
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        SENDING...
                      </>
                    ) : (
                      <>
                        SEND RESET LINK
                        <FontAwesomeIcon icon={faArrowRight} className="text-base group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-[#087692] to-[#0999B3] opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </button>

                <div className="text-center mt-10">
                  <Link 
                    to="/login" 
                    className="text-gray-600 dark:text-gray-400 hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-colors duration-300 font-medium inline-flex items-center gap-2 group"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="text-sm group-hover:-translate-x-1 transition-transform" />
                    Back to Login
                  </Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes float1 {
          0%, 100% { transform: translateY(0px) rotate(-15deg); }
          50% { transform: translateY(-20px) rotate(-15deg); }
        }
        @keyframes float2 {
          0%, 100% { transform: translateY(0px) rotate(25deg); }
          50% { transform: translateY(-15px) rotate(25deg); }
        }
        @keyframes float3 {
          0%, 100% { transform: translateY(0px) rotate(45deg); }
          50% { transform: translateY(-25px) rotate(45deg); }
        }
        .animate-float-1 { animation: float1 6s ease-in-out infinite; }
        .animate-float-2 { animation: float2 7s ease-in-out infinite; }
        .animate-float-3 { animation: float3 8s ease-in-out infinite; }
      `}</style>
    </div>
  );
}

