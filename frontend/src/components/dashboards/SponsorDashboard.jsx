// src/components/dashboards/SponsorDashboard.jsx
import React from 'react';
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { hackathonAPI, sponsorAPI, getImageUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export default function SponsorDashboard({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    activeSponsorships: 0,
    totalSponsoredHackathons: 0,
    pendingRequests: 0,
    totalSponsoredProjects: 0,
    activeAdvertisements: 0
  });
  const [hackathons, setHackathons] = useState([]);
  const [mySponsorships, setMySponsorships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadSponsorData();
  }, []);

  const loadSponsorData = async () => {
    try {
      setError(null);
      
      // Load data in parallel
      const [hackathonsRes, sponsorshipsRes, statsRes] = await Promise.all([
        hackathonAPI.getAll({ limit: 3 }),
        sponsorAPI.getMySponsorships(),
        sponsorAPI.getStats()
      ]);
      
      setHackathons(hackathonsRes.data.hackathons || []);
      setMySponsorships(sponsorshipsRes.data.sponsorships || []);
      
      if (statsRes.data) {
        setStats({
          activeSponsorships: statsRes.data.activeSponsorships || 0,
          totalSponsoredHackathons: statsRes.data.totalSponsoredHackathons || 0,
          pendingRequests: statsRes.data.pendingRequests || 0,
          totalSponsoredProjects: statsRes.data.totalSponsoredProjects || 0,
          activeAdvertisements: statsRes.data.activeAdvertisements || 0
        });
      }
      
    } catch (error) {
      console.error('Failed to load sponsor data:', error);
      setError('Failed to load some dashboard data. Some features may be unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const userInitials = user?.username ? user.username.substring(0, 2).toUpperCase() : 'SP';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-gray-50 dark:bg-gray-900 overflow-hidden m-0 p-0">
      {/* Mobile Menu Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-gray-100 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col flex-shrink-0 transform transition-transform duration-300 ease-in-out ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        {/* User Profile Section */}
        <div className="p-4 lg:p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between lg:justify-start">
            <div className="flex items-center space-x-3 flex-1">
              <div className="w-10 h-10 bg-[#0999B3] rounded-full flex items-center justify-center text-white font-semibold overflow-hidden">
                {user?.profile_picture_url && !imageError ? (
                  <img 
                    src={getImageUrl(user.profile_picture_url)} 
                    alt={user?.username || 'Sponsor'}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{user?.username || 'Sponsor'}</div>
                <div className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 capitalize">{user?.role || 'Sponsor'}</div>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 ml-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-3 lg:p-4 space-y-2 overflow-y-auto">
          <Link
            to="/dashboard"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/dashboard') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="font-medium">Dashboard</span>
          </Link>

          <Link
            to="/sponsor/sponsorships"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/sponsor/sponsorships') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">My Sponsorships</span>
          </Link>

          <Link
            to="/sponsor/request"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/sponsor/request') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="font-medium">Request Sponsorship</span>
          </Link>

          <Link
            to="/sponsor/payments"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/sponsor/payments') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <span className="font-medium">Payments</span>
          </Link>

          <Link
            to="/hackathons"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/hackathons') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            <span className="font-medium">Browse Hackathons</span>
          </Link>

          <Link
            to="/sponsor/participants"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/sponsor/participants') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="font-medium">Participants & Teams</span>
          </Link>

          <Link
            to="/sponsor/advertisements"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/sponsor/advertisements') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
            <span className="font-medium">My Advertisements</span>
          </Link>

          <Link
            to="/sponsor/profile"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/sponsor/profile') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span className="font-medium">Company Profile</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto min-w-0">
        {/* Mobile Header with Menu Button */}
        <div className="lg:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Dashboard</h1>
          <div className="w-6"></div>
        </div>

        {children ? (
          <div className="p-4 sm:p-6">
            {children}
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-6 lg:space-y-8">
          {/* Error Alert */}
          {error && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 sm:p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <span className="text-yellow-400">⚠️</span>
                </div>
                <div className="ml-3 flex-1 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-yellow-800 dark:text-yellow-300">
                    Partial Data Loaded
                  </h3>
                  <div className="mt-1 text-xs sm:text-sm text-yellow-700 dark:text-yellow-400">
                    <p>{error}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Welcome Header */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Welcome back, {user.username}! 👋
            </h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-2">
              Manage your sponsorships, connect with participants, and grow your brand.
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 lg:mb-12">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">💼</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Active Sponsorships</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.activeSponsorships}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">🏆</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Sponsored Hackathons</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.totalSponsoredHackathons}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">💻</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Sponsored Projects</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.totalSponsoredProjects}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">📢</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Active Ads</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.activeAdvertisements}</p>
                </div>
              </div>
            </div>
          </div>

          {/* My Active Sponsorships */}
          {mySponsorships.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-8 shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-t-lg">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">My Active Sponsorships</h2>
                  <Link 
                    to="/sponsor/sponsorships"
                    className="text-sm text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] font-medium"
                  >
                    View all →
                  </Link>
                </div>
              </div>
              
              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {mySponsorships.slice(0, 3).map((sponsorship) => (
                    <div key={sponsorship.id} className="border border-[#0999B3]/20 dark:border-[#0999B3]/30 rounded-lg p-4 sm:p-5 bg-[#0999B3]/5 dark:bg-[#0999B3]/10">
                      <div className="flex items-start justify-between mb-3 gap-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-base sm:text-lg flex-1 min-w-0">
                          {sponsorship.hackathon_name}
                        </h3>
                        <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${
                          sponsorship.status === 'approved' || sponsorship.status === 'active' 
                            ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]' 
                            : sponsorship.status === 'pending'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                        }`}>
                          {sponsorship.status}
                        </span>
                      </div>
                      
                      <div className="space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-4">
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">💰</span>
                          <span className="truncate">Tier: {sponsorship.tier_name || 'N/A'}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">💵</span>
                          <span className="truncate">Amount: ${parseFloat(sponsorship.amount || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">📅</span>
                          <span className="truncate">Sponsored: {new Date(sponsorship.sponsored_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <Link
                        to={`/hackathons/${sponsorship.hackathon_id}`}
                        className="block w-full bg-[#0999B3] text-white text-center py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#08819A] transition-colors text-xs sm:text-sm font-medium shadow-sm"
                      >
                        View Hackathon
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Featured Hackathons Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-12 shadow-sm">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 rounded-t-lg">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Featured Hackathons</h2>
                <Link to="/hackathons" className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] font-medium text-sm flex items-center">
                  View all <span className="ml-1">→</span>
                </Link>
              </div>
            </div>
            
            <div className="p-4 sm:p-6">
              {hackathons.length === 0 ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl sm:text-3xl text-gray-400 dark:text-gray-500">🏆</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2">No hackathons available yet</h3>
                  <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-md mx-auto px-4">
                    Check back soon for exciting hackathon opportunities!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {hackathons.map((hackathon) => (
                    <div key={hackathon.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 sm:p-5 hover:border-[#0999B3] hover:shadow-md transition-all duration-300 bg-white dark:bg-gray-800 group">
                      <div className="flex items-start justify-between mb-3 gap-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-base sm:text-lg group-hover:text-[#0999B3] transition-colors flex-1 min-w-0">
                          {hackathon.name}
                        </h3>
                        <span className={`inline-flex items-center px-2 py-0.5 sm:px-2.5 rounded-full text-xs font-medium flex-shrink-0 ${
                          hackathon.status === 'published' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                          hackathon.status === 'ongoing' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                          hackathon.status === 'completed' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                          'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                        }`}>
                          {hackathon.status?.charAt(0).toUpperCase() + hackathon.status?.slice(1)}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm line-clamp-3 mb-4 leading-relaxed">
                        {hackathon.description}
                      </p>
                      
                      <div className="space-y-2 text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-4">
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">📅</span>
                          <span className="truncate">{new Date(hackathon.start_date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">📍</span>
                          <span className="capitalize truncate">
                            {hackathon.location_type === 'virtual' ? 'Virtual Event' : 
                             hackathon.location_type === 'physical' ? hackathon.location : 
                             `${hackathon.location} (Hybrid)`}
                          </span>
                        </div>
                      </div>

                      {/* Sponsor Logos */}
                      {hackathon.sponsors && hackathon.sponsors.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 mb-4">
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Sponsored by</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {hackathon.sponsors.slice(0, 3).map((sponsor, idx) => (
                              sponsor.logo_url ? (
                                <img 
                                  key={sponsor.sponsor_id || idx}
                                  src={getImageUrl(sponsor.logo_url)}
                                  alt={sponsor.company_name || 'Sponsor'}
                                  className="h-10 w-10 rounded-full object-cover opacity-80 hover:opacity-100 transition-opacity border border-gray-200 dark:border-gray-700"
                                  title={sponsor.company_name || 'Sponsor'}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div 
                                  key={sponsor.sponsor_id || idx}
                                  className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-700 text-xs flex items-center justify-center text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600"
                                  title={sponsor.company_name || 'Sponsor'}
                                >
                                  {sponsor.company_name?.substring(0, 2).toUpperCase() || 'SP'}
                                </div>
                              )
                            ))}
                            {hackathon.sponsors.length > 3 && (
                              <span className="text-xs text-gray-400 dark:text-gray-500">
                                +{hackathon.sponsors.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-2 mt-4">
                        <Link
                          to={`/hackathons/${hackathon.id}`}
                          className="flex-1 bg-[#0999B3] text-white text-center py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#08819A] transition-colors text-xs sm:text-sm font-medium shadow-sm"
                        >
                          View Details
                        </Link>
                        <Link
                          to={`/sponsor/request?hackathonId=${hackathon.id}`}
                          className="flex-1 bg-white dark:bg-gray-800 border border-[#0999B3] text-[#0999B3] dark:text-[#0999B3] text-center py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#0999B3]/5 dark:hover:bg-[#0999B3]/10 transition-colors text-xs sm:text-sm font-medium"
                        >
                          Sponsor
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* What Sponsors Can Do Section */}
          <div className="mb-8 lg:mb-12">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4">What Sponsors Can Do</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                  <span className="text-[#0999B3] font-semibold">1</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Sponsor Hackathons</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Support events and gain visibility</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                  <span className="text-[#0999B3] font-semibold">2</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Connect with Participants</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Reach out to teams and projects</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                  <span className="text-[#0999B3] font-semibold">3</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Manage Advertisements</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Promote your brand</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}
      </main>
    </div>
  );
}

