import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { adminAPI, getImageUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import React from 'react';

export default function AdminDashboard({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingOrganizers: 0,
    approvedOrganizers: 0,
    totalHackathons: 0,
    totalProjects: 0
  });
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      const response = await adminAPI.getStats();
      setStats(response.data.stats);
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const userInitials = user?.username ? user.username.substring(0, 2).toUpperCase() : 'AD';

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Mobile Menu Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 md:w-56 lg:w-64 bg-gray-100 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transform transition-transform duration-300 ease-in-out ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}>
        {/* User Profile Section */}
        <div className="p-3 sm:p-4 md:p-5 lg:p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between md:justify-start">
            <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 lg:w-12 lg:h-12 bg-[#0999B3] rounded-full flex items-center justify-center text-white font-semibold overflow-hidden shrink-0">
                {user?.profile_picture_url && !imageError ? (
                  <img 
                    src={getImageUrl(user.profile_picture_url)} 
                    alt={user?.username || 'Admin'}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span className="text-xs sm:text-sm md:text-base">{userInitials}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-gray-900 dark:text-white text-xs sm:text-sm md:text-base truncate">{user?.username || 'Admin'}</div>
                <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400 capitalize truncate">{user?.role || 'Admin'}</div>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 ml-2 flex-shrink-0"
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-2 sm:p-3 md:p-4">
          <div className="space-y-1">
            <Link
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center space-x-2 sm:space-x-3 px-2 sm:px-3 py-2 rounded-lg transition-colors text-sm sm:text-base ${
                isActive('/admin') && location.pathname === '/admin'
                  ? 'bg-[#0999B3] text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-base sm:text-lg flex-shrink-0">📊</span>
              <span className="font-medium truncate">Dashboard</span>
            </Link>

            <Link
              to="/admin/organizers/pending"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center space-x-2 sm:space-x-3 px-2 sm:px-3 py-2 rounded-lg transition-colors text-sm sm:text-base ${
                isActive('/admin/organizers/pending')
                  ? 'bg-[#0999B3] text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-base sm:text-lg flex-shrink-0">⏳</span>
              <span className="font-medium truncate flex-1 min-w-0">Pending Organizers</span>
              {stats.pendingOrganizers > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs font-bold px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full flex-shrink-0">
                  {stats.pendingOrganizers}
                </span>
              )}
            </Link>

            <Link
              to="/admin/organizers"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center space-x-2 sm:space-x-3 px-2 sm:px-3 py-2 rounded-lg transition-colors text-sm sm:text-base ${
                isActive('/admin/organizers') && location.pathname === '/admin/organizers'
                  ? 'bg-[#0999B3] text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-base sm:text-lg flex-shrink-0">👥</span>
              <span className="font-medium truncate">All Organizers</span>
            </Link>

            <Link
              to="/admin/advertisements"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center space-x-2 sm:space-x-3 px-2 sm:px-3 py-2 rounded-lg transition-colors text-sm sm:text-base ${
                isActive('/admin/advertisements')
                  ? 'bg-[#0999B3] text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-base sm:text-lg flex-shrink-0">📢</span>
              <span className="font-medium truncate">Advertisements</span>
            </Link>

            <Link
              to="/admin/statistics"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center space-x-2 sm:space-x-3 px-2 sm:px-3 py-2 rounded-lg transition-colors text-sm sm:text-base ${
                isActive('/admin/statistics')
                  ? 'bg-[#0999B3] text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-base sm:text-lg flex-shrink-0">📊</span>
              <span className="font-medium truncate">System Statistics</span>
            </Link>

            <div className="pt-3 sm:pt-4 mt-3 sm:mt-4 border-t border-gray-200 dark:border-gray-700">
              <Link
                to="/profile"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center space-x-2 sm:space-x-3 px-2 sm:px-3 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm sm:text-base"
              >
                <span className="text-base sm:text-lg flex-shrink-0">👤</span>
                <span className="font-medium truncate">My Profile</span>
              </Link>
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        {/* Mobile Header */}
        <div className="md:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white p-1"
          >
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate mx-2">Admin Dashboard</h1>
          <div className="w-5 sm:w-6"></div>
        </div>

        {children ? (
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {children}
          </div>
        ) : (
          /* Dashboard Content */
          <div className="p-3 sm:p-4 md:p-6 lg:p-8">
            <div className="mb-4 sm:mb-6 lg:mb-8">
              <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2">Admin Dashboard</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">Manage organizers and monitor platform activity</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6 mb-4 sm:mb-6 lg:mb-8">
              <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-red-500 p-3 sm:p-4 md:p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm md:text-base text-gray-600 dark:text-gray-400 mb-1 sm:mb-2">Pending Organizers</p>
                    <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white">{stats.pendingOrganizers}</p>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2 sm:ml-3">
                    <span className="text-lg sm:text-xl md:text-2xl lg:text-3xl">⏳</span>
                  </div>
                </div>
                <Link
                  to="/admin/organizers/pending"
                  className="mt-2 sm:mt-3 text-xs sm:text-sm md:text-base text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium inline-block"
                >
                  Review Requests →
                </Link>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-green-500 p-3 sm:p-4 md:p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm md:text-base text-gray-600 dark:text-gray-400 mb-1 sm:mb-2">Approved Organizers</p>
                    <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white">{stats.approvedOrganizers}</p>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2 sm:ml-3">
                    <span className="text-lg sm:text-xl md:text-2xl lg:text-3xl">✅</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-blue-500 p-3 sm:p-4 md:p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm md:text-base text-gray-600 dark:text-gray-400 mb-1 sm:mb-2">Total Users</p>
                    <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white">{stats.totalUsers}</p>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2 sm:ml-3">
                    <span className="text-lg sm:text-xl md:text-2xl lg:text-3xl">👥</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-purple-500 p-3 sm:p-4 md:p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm md:text-base text-gray-600 dark:text-gray-400 mb-1 sm:mb-2">Total Hackathons</p>
                    <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white">{stats.totalHackathons}</p>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2 sm:ml-3">
                    <span className="text-lg sm:text-xl md:text-2xl lg:text-3xl">🏆</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-5 md:p-6">
              <h2 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <Link
                  to="/admin/organizers/pending"
                  className="flex items-center justify-between p-3 sm:p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                    <span className="text-xl sm:text-2xl flex-shrink-0">⏳</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm sm:text-base text-gray-900 dark:text-white truncate">Review Pending Organizers</div>
                      <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{stats.pendingOrganizers} pending request{stats.pendingOrganizers !== 1 ? 's' : ''}</div>
                    </div>
                  </div>
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>

                <Link
                  to="/admin/organizers"
                  className="flex items-center justify-between p-3 sm:p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                    <span className="text-xl sm:text-2xl flex-shrink-0">👥</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm sm:text-base text-gray-900 dark:text-white truncate">View All Organizers</div>
                      <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{stats.approvedOrganizers} approved</div>
                    </div>
                  </div>
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

