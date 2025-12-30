// src/components/dashboards/ParticipantDashboard.jsx - CORRECTED VERSION
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { hackathonAPI, teamAPI, projectAPI, participantAPI, getImageUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import AdvertisementSidebar from '../common/AdvertisementSidebar';
import React from 'react';

export default function ParticipantDashboard({ children }) {
  const { user, isOrganizer, isJudge } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    totalHackathons: 0,
    myRegistrations: 0,
    myTeams: 0,
    myProjects: 0
  });
  const [hackathons, setHackathons] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [mentorAvailability, setMentorAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [registering, setRegistering] = useState({});
  const [imageError, setImageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadParticipantData();
  }, []);

  const loadParticipantData = async () => {
    try {
      setError(null);
      
      // Load hackathons and registrations in parallel
      const [hackathonsRes, registrationsRes] = await Promise.all([
        hackathonAPI.getAll({ limit: 6 }),
        hackathonAPI.getMyRegistrations()
      ]);
      
      setHackathons(hackathonsRes.data.hackathons || []);
      setMyRegistrations(registrationsRes.data.registrations || []);
      
      // Set initial stats
      setStats({
        totalHackathons: hackathonsRes.data.pagination?.total || hackathonsRes.data.hackathons?.length || 0,
        myRegistrations: registrationsRes.data.registrations?.length || 0,
        myTeams: 0,
        myProjects: 0
      });

      // Try to load teams data
      try {
        const teamsRes = await teamAPI.getMyTeams();
        if (teamsRes.data.teams) {
          setStats(prev => ({
            ...prev,
            myTeams: teamsRes.data.teams.length
          }));
        }
      } catch (teamError) {
        console.log('Teams API not available yet');
      }

      // Try to load projects data
      try {
        const projectsRes = await projectAPI.getMyTeamProject();
        if (projectsRes.data.project) {
          setStats(prev => ({
            ...prev,
            myProjects: 1
          }));
        }
      } catch (projectError) {
        console.log('Projects API not available yet');
      }

      // Load sessions and mentor availability
      try {
        const [sessionsRes, availabilityRes] = await Promise.all([
          participantAPI.getSessions({ limit: 5 }).catch(() => ({ data: { sessions: [] } })),
          participantAPI.getMentorAvailability().catch(() => ({ data: { mentors: [] } }))
        ]);
        setSessions(sessionsRes.data.sessions || []);
        setMentorAvailability(availabilityRes.data.mentors || []);
      } catch (sessionError) {
        console.log('Sessions/availability API not available yet');
      }
      
    } catch (error) {
      console.error('Failed to load participant data:', error);
      setError('Failed to load some dashboard data. Some features may be unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const handleRegister = async (hackathonId) => {
    try {
      setRegistering(prev => ({ ...prev, [hackathonId]: true }));
      
      await hackathonAPI.register({ hackathon_id: hackathonId });
      
      // Reload data to reflect new registration
      await loadParticipantData();
      
      // Show success message
      setError(null);
      
    } catch (error) {
      console.error('Registration failed:', error);
      setError(error.response?.data?.message || 'Failed to register for hackathon');
    } finally {
      setRegistering(prev => ({ ...prev, [hackathonId]: false }));
    }
  };

  // ADD THE MISSING FUNCTION
  const handleCancelRegistration = async (registrationId) => {
    try {
      // Add confirmation dialog
      if (!window.confirm('Are you sure you want to cancel your registration?')) {
        return;
      }

      await hackathonAPI.cancelRegistration(registrationId);
      
      // Reload data to reflect cancelled registration
      await loadParticipantData();
      
      // Show success message
      setError(null);
      
    } catch (error) {
      console.error('Cancel registration failed:', error);
      setError(error.response?.data?.message || 'Failed to cancel registration');
    }
  };

  const isRegistered = (hackathonId) => {
    return myRegistrations.some(reg => reg.hackathon_id === hackathonId);
  };

  const isActive = (path) => {
    if (path === '/projects') {
      return location.pathname.startsWith('/projects') && !location.pathname.startsWith('/projects/organizer');
    }
    if (path === '/participant/results') {
      return location.pathname === '/participant/results';
    }
    if (path === '/certificates') {
      return location.pathname === '/certificates';
    }
    return location.pathname === path;
  };

  const userInitials = user?.username ? user.username.substring(0, 2).toUpperCase() : 'PA';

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
                  alt={user?.username || 'Participant'}
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <span>{userInitials}</span>
              )}
            </div>
            <div>
              <div className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{user?.username || 'Participant'}</div>
              <div className="text-xs lg:text-sm text-gray-500 dark:text-white capitalize">{user?.role || 'Participant'}</div>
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
            <span className="font-medium">Hackathons</span>
          </Link>

          <Link
            to="/teams"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/teams') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="font-medium">Teams</span>
          </Link>

          <Link
            to="/projects"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/projects') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="font-medium">Projects</span>
          </Link>

          <Link
            to="/participant/sessions"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/participant/sessions') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="font-medium">My Sessions</span>
          </Link>

          <Link
            to="/participant/mentors/availability"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/participant/mentors/availability') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">Mentor Availability</span>
          </Link>

          <Link
            to="/participant/results"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/participant/results') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="font-medium">My Results</span>
          </Link>

          <Link
            to="/certificates"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/certificates') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="font-medium">Certificates</span>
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

        <div className="p-4 sm:p-6 space-y-6 lg:space-y-8">
          {/* Render children if provided (for pages like Sessions, Availability), otherwise render dashboard content */}
          {children ? (
            children
          ) : (
            <>
          {/* Error Alert */}
          {error && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="text-yellow-400">⚠️</span>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                {error.includes('Failed') ? 'Partial Data Loaded' : 'Registration Issue'}
              </h3>
              <div className="mt-1 text-sm text-yellow-700 dark:text-yellow-400">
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
          Ready to build something amazing, {user.username}? Explore hackathons and join teams.
        </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 lg:mb-12">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg sm:text-xl">🏆</span>
            </div>
            <div className="ml-3 sm:ml-4 min-w-0">
              <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Total Hackathons</h3>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.totalHackathons}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg sm:text-xl">📝</span>
            </div>
            <div className="ml-3 sm:ml-4 min-w-0">
              <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">My Registrations</h3>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.myRegistrations}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg sm:text-xl">👥</span>
            </div>
            <div className="ml-3 sm:ml-4 min-w-0">
              <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">My Teams</h3>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.myTeams}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg sm:text-xl">💻</span>
            </div>
            <div className="ml-3 sm:ml-4 min-w-0">
              <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">My Projects</h3>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.myProjects}</p>
            </div>
          </div>
        </div>
          </div>

          {/* My Registered Hackathons */}
          {myRegistrations.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-8 shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-t-lg">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">My Registered Hackathons</h2>
                  <span className="text-sm text-[#0999B3] font-medium">
                    {myRegistrations.length} registered
                  </span>
                </div>
              </div>
              
              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {myRegistrations.slice(0, 3).map((registration) => (
                    <div key={registration.id} className="border border-[#0999B3]/20 dark:border-[#0999B3]/30 rounded-lg p-4 sm:p-5 bg-[#0999B3]/5 dark:bg-[#0999B3]/10">
                      <div className="flex items-start justify-between mb-3 gap-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-base sm:text-lg flex-1 min-w-0">
                          {registration.hackathon_name}
                        </h3>
                        <span className="text-xs bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-2 py-1 rounded-full flex-shrink-0">
                          Registered
                        </span>
                      </div>
                      
                      <div className="space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-4">
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">📅</span>
                          <span className="truncate">Starts: {new Date(registration.start_date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="w-5 flex-shrink-0">📍</span>
                          <span className="capitalize truncate">
                            {registration.location_type === 'virtual' ? 'Virtual Event' : registration.location}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <Link
                          to={`/hackathons/${registration.hackathon_id}`}
                          className="flex-1 bg-[#0999B3] text-white text-center py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#087692] transition-colors text-xs sm:text-sm font-medium shadow-sm"
                        >
                          View Details
                        </Link>
                        <button 
                          onClick={() => handleCancelRegistration(registration.id)}
                          className="flex-1 bg-[#087692] text-white py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#065a6d] transition-colors text-xs sm:text-sm font-medium shadow-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Upcoming Sessions Section */}
          {sessions.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-8 shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-t-lg flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Upcoming Mentoring Sessions</h2>
                <Link
                  to="/participant/sessions"
                  className="text-sm text-[#0999B3] hover:text-[#087692] font-medium"
                >
                  View All →
                </Link>
              </div>
              <div className="p-4 sm:p-6">
                {sessions.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500 dark:text-gray-400">No upcoming sessions scheduled.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sessions.map((session) => (
                      <div key={session.id} className="border border-[#0999B3]/20 dark:border-[#0999B3]/30 rounded-lg p-4 sm:p-5 bg-[#0999B3]/5 dark:bg-[#0999B3]/10 hover:bg-[#0999B3]/10 dark:hover:bg-[#0999B3]/20 transition-colors">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start mb-3 gap-2">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 dark:text-white text-base sm:text-lg mb-1">
                              {session.team.name} - {session.title}
                            </h4>
                            {session.description && (
                              <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm mb-3 line-clamp-2">
                                {session.description}
                              </p>
                            )}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                              <span className="truncate">
                                {session.project ? session.project.name : session.hackathon.name}
                              </span>
                              {session.durationMinutes && (
                                <span>{session.durationMinutes} min</span>
                              )}
                              {session.mentor && (
                                <span className="flex items-center gap-1">
                                  <span>👤</span>
                                  <span>{session.mentor.username}</span>
                                </span>
                              )}
                            </div>
                          </div>
                          <span className={`text-xs px-2 sm:px-3 py-1 rounded-full sm:ml-4 flex-shrink-0 ${
                            session.status === 'scheduled' 
                              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                              : session.status === 'in_progress'
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                          }`}>
                            {session.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-700">
                          <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                            📅 {new Date(session.scheduledAt).toLocaleString()}
                          </span>
                          {session.meetingLink && (
                            <a
                              href={session.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs sm:text-sm text-[#0999B3] hover:text-[#087692] font-medium flex items-center gap-1"
                            >
                              Join Session →
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mentor Availability Section */}
          {mentorAvailability.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-8 shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-t-lg flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">My Assigned Mentor Availability</h2>
                <Link
                  to="/participant/mentors/availability"
                  className="text-sm text-[#0999B3] hover:text-[#087692] font-medium"
                >
                  View All →
                </Link>
              </div>
              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {mentorAvailability.map((mentor) => (
                    <div key={`${mentor.id}-${mentor.hackathon.id}`} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {mentor.profilePicture ? (
                            <img
                              src={getImageUrl(mentor.profilePicture)}
                              alt={mentor.username}
                              className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[#0999B3] flex items-center justify-center text-white font-semibold flex-shrink-0">
                              {mentor.username.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base truncate">
                              {mentor.username}
                            </h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {mentor.hackathon.name}
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${
                          mentor.availability.isAvailable
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                        }`}>
                          {mentor.availability.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      {mentor.availability.availableHoursStart && mentor.availability.availableHoursEnd && (
                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                          <span className="font-medium">Hours:</span> {mentor.availability.availableHoursStart} - {mentor.availability.availableHoursEnd}
                        </div>
                      )}
                      {mentor.availability.notes && (
                        <p className="text-xs text-gray-500 dark:text-gray-500 line-clamp-2">
                          {mentor.availability.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Featured Hackathons Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-12 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 rounded-t-lg">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Featured Hackathons</h2>
            <Link to="/hackathons" className="text-[#0999B3] hover:text-[#087692] font-medium text-sm flex items-center">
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
                Check back soon for exciting hackathon opportunities and challenges!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {hackathons.map((hackathon) => {
                const registered = isRegistered(hackathon.id);
                const isRegistering = registering[hackathon.id]; // FIXED: Renamed to avoid conflict
                
                return (
                  <div key={hackathon.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 sm:p-5 hover:border-[#0999B3] hover:shadow-md transition-all duration-300 bg-white dark:bg-gray-800 group">
                    <div className="flex items-start justify-between mb-3 gap-2">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-base sm:text-lg group-hover:text-[#0999B3] transition-colors flex-1 min-w-0">
                        {hackathon.name}
                      </h3>
                      <span className={`inline-flex items-center px-2 py-0.5 sm:px-2.5 rounded-full text-xs font-medium flex-shrink-0 ${
                        hackathon.status === 'published' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3]' :
                        hackathon.status === 'ongoing' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3]' :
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
                                className="h-10 w-10 rounded-full object-cover opacity-80 hover:opacity-100 transition-opacity border border-gray-200 dark:border-gray-600"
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
                        className="flex-1 bg-[#0999B3] text-white text-center py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#087692] transition-colors text-xs sm:text-sm font-medium shadow-sm"
                      >
                        View Details
                      </Link>
                      
                      {hackathon.status === 'published' && !registered && !isOrganizer && !isJudge && (
                        <button 
                          onClick={() => handleRegister(hackathon.id)}
                          disabled={isRegistering}
                          className="flex-1 bg-[#0999B3] text-white py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg hover:bg-[#087692] disabled:bg-[#0999B3]/50 transition-colors text-xs sm:text-sm font-medium shadow-sm"
                        >
                          {isRegistering ? 'Registering...' : 'Register'}
                        </button>
                      )}
                      
                      {registered && (
                        <button 
                          disabled
                          className="flex-1 bg-gray-500 text-white py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg text-xs sm:text-sm font-medium shadow-sm cursor-not-allowed"
                        >
                          Registered ✓
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-8 lg:mb-12">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link 
              to="/hackathons"
              className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-[#0999B3]/5 dark:hover:bg-[#0999B3]/10 transition-colors"
            >
              <span className="text-[#0999B3] text-xl">🏆</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Explore Hackathons</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Find your next challenge</p>
              </div>
            </Link>
            
            <Link 
              to="/teams"
              className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-[#0999B3]/5 dark:hover:bg-[#0999B3]/10 transition-colors"
            >
              <span className="text-[#0999B3] text-xl">👥</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Browse Teams</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Join or create teams</p>
              </div>
            </Link>
            
            <Link 
              to="/projects" 
              className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-[#0999B3]/5 dark:hover:bg-[#0999B3]/10 transition-colors"
            >
              <span className="text-[#0999B3] text-xl">💻</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">View Projects</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">See amazing creations</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4">What Participants Can Do </h3>
          <div className="space-y-3">
            <div className="flex items-center space-x-3 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
              <span className="text-[#0999B3] font-semibold">1</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Join Hackathon</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Find and register for events</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
              <span className="text-[#0999B3] font-semibold">2</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Form Team</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Collaborate with other participants</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
              <span className="text-[#0999B3] font-semibold">3</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Build & Submit</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Create and submit projects</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advertisements Section */}
      <div className="mb-8 lg:mb-12">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4">Our Sponsors</h3>
        <AdvertisementSidebar limit={3} />
      </div>
      </>
          )}
      </div>
      </main>
    </div>
  );
}