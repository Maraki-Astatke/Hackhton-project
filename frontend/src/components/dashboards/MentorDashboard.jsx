import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import React from 'react';
import { mentorAPI, getImageUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export default function MentorDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    mentoredTeams: 0,
    sessionsConducted: 0,
    feedbackProvided: 0,
    availability: 'Available'
  });
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch stats and upcoming sessions in parallel
        const [statsResponse, sessionsResponse] = await Promise.all([
          mentorAPI.getStats(),
          mentorAPI.getUpcomingSessions({ limit: 5 })
        ]);

        setStats(statsResponse.data.stats);
        setSessions(sessionsResponse.data.sessions || []);
      } catch (err) {
        console.error('Error fetching mentor dashboard data:', err);
        setError(err.response?.data?.message || 'Failed to load dashboard data');
        // Set default values on error
        setStats({
          mentoredTeams: 0,
          sessionsConducted: 0,
          feedbackProvided: 0,
          availability: 'Available'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Check if it's today
    if (date.toDateString() === now.toDateString()) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
    }
    
    // Check if it's tomorrow
    if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
    }
    
    // Otherwise format as date
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path);
  };

  const userInitials = user?.username ? user.username.substring(0, 2).toUpperCase() : 'ME';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-gray-50 dark:bg-gray-900 overflow-hidden m-0 p-0">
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
                    alt={user?.username || 'Mentor'}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{user?.username || 'Mentor'}</div>
                <div className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 capitalize">{user?.role || 'Mentor'}</div>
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
            to="/mentor/sessions"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/mentor/sessions') 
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
            to="/mentor/teams"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/mentor/teams') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="font-medium">Assigned Teams</span>
          </Link>

          <Link
            to="/mentor/availability"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/mentor/availability') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">Set Availability</span>
          </Link>

          <Link
            to="/mentor/resources"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/mentor/resources') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span className="font-medium">Resources</span>
          </Link>

          <Link
            to="/mentor/results"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/mentor/results') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="font-medium">View Results</span>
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

        <div className="p-4 sm:p-6 space-y-6 lg:space-y-8 w-full">
          {/* Error Alert */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 sm:p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <span className="text-red-400">⚠️</span>
                </div>
                <div className="ml-3 flex-1 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-red-800 dark:text-red-300">Error</h3>
                  <div className="mt-1 text-xs sm:text-sm text-red-700 dark:text-red-400">
                    <p>{error}</p>
                  </div>
                </div>
                <button 
                  onClick={() => window.location.reload()} 
                  className="ml-2 bg-red-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded hover:bg-red-700 text-xs sm:text-sm flex-shrink-0"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Welcome Header */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Welcome back, {user?.username || 'Mentor'}! 🎓
            </h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-2">
              Guide teams, share your expertise, and help developers build amazing projects.
            </p>
          </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 lg:mb-12">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">👥</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Mentored Teams</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.mentoredTeams}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">💬</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Sessions Conducted</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.sessionsConducted}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">📝</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Feedback Provided</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.feedbackProvided}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:border-[#0999B3] transition-colors hover:shadow-md">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg sm:text-xl">🟢</span>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0">
                  <h3 className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Availability</h3>
                  <p className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white">{stats.availability}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Sessions */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-6 lg:mb-8 shadow-sm">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 dark:border-gray-700 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-t-lg">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Upcoming Mentoring Sessions</h2>
            </div>
            <div className="p-4 sm:p-6">
          
              {sessions.length === 0 ? (
                <div className="text-center py-6 sm:py-8 text-gray-500 dark:text-gray-400">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-xl sm:text-2xl text-gray-400 dark:text-gray-500">💬</span>
                  </div>
                  <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mb-2">No upcoming sessions scheduled.</p>
                  <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">Sessions will appear here once they are scheduled.</p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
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
                          </div>
                        </div>
                        <span className={`text-xs px-2 sm:px-3 py-1 rounded-full sm:ml-4 flex-shrink-0 ${
                          session.status === 'scheduled' 
                            ? 'bg-[#E6F7FA] dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]' 
                            : session.status === 'in_progress'
                            ? 'bg-[#0BB3D1] text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                        }`}>
                          {formatDate(session.scheduledAt)}
                        </span>
                      </div>
                      {session.meetingLink && (
                        <div className="mt-3">
                          <a 
                            href={session.meetingLink} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-block bg-[#0999B3] text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm hover:bg-[#077A8F] transition-colors font-medium w-full sm:w-auto text-center"
                          >
                            Join Session
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}