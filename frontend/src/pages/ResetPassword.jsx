// src/pages/ResetPassword.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock, faArrowRight, faCheckCircle, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import { authAPI } from '../services/api';
import React from 'react';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [formData, setFormData] = useState({ 
    password: '', 
    confirmPassword: '' 
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setError('Invalid reset link. Please request a new password reset.');
    }
  }, [token]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Invalid reset link. Please request a new password reset.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      await authAPI.resetPassword(token, formData.password);
      setSuccess(true);
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex items-center justify-center p-5 font-inter">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-2xl p-10 text-center border border-gray-100/50">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FontAwesomeIcon icon={faCheckCircle} className="text-green-600 text-4xl" />
            </div>
            <h1 className="text-3xl font-bold mb-4 text-gray-900 font-atrievica">
              Password Reset Successful!
            </h1>
            <p className="text-gray-600 mb-8 leading-relaxed">
              Your password has been successfully reset. You can now log in with your new password.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Redirecting to login page...
            </p>
            <Link
              to="/login"
              className="inline-block bg-gradient-to-r from-[#0999B3] to-[#087692] text-white border-none py-4 px-8 rounded-2xl text-lg font-bold uppercase tracking-wider cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl hover:shadow-[#0999B3]/25"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex items-center justify-center p-5 font-inter">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-2xl p-10 text-center border border-gray-100/50">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-600 text-4xl" />
            </div>
            <h1 className="text-3xl font-bold mb-4 text-gray-900 font-atrievica">
              Invalid Reset Link
            </h1>
            <p className="text-gray-600 mb-8 leading-relaxed">
              This password reset link is invalid or has expired. Please request a new password reset.
            </p>
            <Link
              to="/forgot-password"
              className="inline-block bg-gradient-to-r from-[#0999B3] to-[#087692] text-white border-none py-4 px-8 rounded-2xl text-lg font-bold uppercase tracking-wider cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl hover:shadow-[#0999B3]/25"
            >
              Request New Reset Link
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 flex items-center justify-center p-5 font-inter">
      <div className="w-full max-w-6xl flex justify-center items-center">
        <div className="bg-white rounded-3xl shadow-2xl flex w-full max-w-6xl min-h-[600px] overflow-hidden shadow-[0_25px_50px_rgba(9,153,179,0.15)] border border-gray-100/50">
          {/* Decorative Left Section */}
          <div className="flex-1 bg-gradient-to-br from-[#0999B3] via-[#0bb8d4] to-[#077a96] relative overflow-hidden flex items-center justify-center rounded-l-3xl">
            <div className="absolute w-80 h-64 bg-gradient-to-br from-[#0999B3]/90 to-[#0bb8d4]/80 rounded-[60%_40%_70%_30%] -top-12 -left-16 rotate-[-15deg] opacity-90 animate-float-1 shadow-2xl"></div>
            <div className="absolute w-64 h-52 bg-gradient-to-br from-[#0bb8d4]/80 to-[#077a96]/90 rounded-[50%_60%_40%_70%] top-20 -right-16 rotate-[25deg] opacity-90 animate-float-2 shadow-xl"></div>
            <div className="absolute w-48 h-40 bg-gradient-to-br from-[#0999B3]/80 to-[#077a96]/80 rounded-[70%_30%_60%_40%] -bottom-12 left-8 rotate-[45deg] opacity-90 animate-float-3 shadow-lg"></div>
            
            <div className="relative z-10 text-center text-white px-12">
              <h2 className="text-5xl font-bold mb-6 font-atrievica tracking-wide">
                Set New Password
              </h2>
              <p className="text-white/80 text-xl leading-relaxed max-w-md">
                Enter your new password below. Make sure it's strong and secure.
              </p>
            </div>
          </div>

          {/* Form Section */}
          <div className="flex-[1.5] p-14 flex flex-col justify-center relative">
            <div className="absolute top-0 right-0 w-40 h-40 bg-[#0999B3]/5 rounded-full -translate-y-20 translate-x-20"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#0999B3]/5 rounded-full translate-y-16 -translate-x-16"></div>

            <div className="relative z-10">
              <h1 className="text-6xl font-bold text-center mb-14 tracking-tight font-atrievica">
                <span className="bg-gradient-to-r from-[#0999B3] to-[#087692] bg-clip-text text-transparent">
                  Reset Password
                </span>
              </h1>

              {error && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-10">
                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faLock} 
                    className="absolute left-6 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl z-10 transition-colors duration-300 group-focus-within:text-[#0999B3]" 
                  />
                  <input 
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter new password"
                    className="w-full py-6 pl-16 pr-8 border-2 border-gray-200 rounded-2xl text-lg bg-gray-50/50 transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white focus:shadow-lg focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400"
                  />
                </div>

                <div className="relative group">
                  <FontAwesomeIcon 
                    icon={faLock} 
                    className="absolute left-6 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl z-10 transition-colors duration-300 group-focus-within:text-[#0999B3]" 
                  />
                  <input 
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm new password"
                    className="w-full py-6 pl-16 pr-8 border-2 border-gray-200 rounded-2xl text-lg bg-gray-50/50 transition-all duration-300 outline-none focus:border-[#0999B3] focus:bg-white focus:shadow-lg focus:shadow-[#0999B3]/10 font-medium placeholder-gray-400"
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
                        RESETTING...
                      </>
                    ) : (
                      <>
                        RESET PASSWORD
                        <FontAwesomeIcon icon={faArrowRight} className="text-base group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-[#087692] to-[#0999B3] opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </button>

                <div className="text-center mt-10">
                  <Link 
                    to="/login" 
                    className="text-gray-600 hover:text-[#0999B3] transition-colors duration-300 font-medium inline-flex items-center gap-2"
                  >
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

