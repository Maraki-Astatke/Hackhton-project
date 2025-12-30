import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { hackathonAPI, projectAPI, getImageUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import React from 'react';

export default function OrganizerDashboard({ children }) {
  const { user, isPendingOrganizer } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    totalHackathons: 0,
    activeHackathons: 0,
    totalParticipants: 0,
    totalSubmissions: 0,
    pendingHackathons: 0
  });
  const [myHackathons, setMyHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState({});
  const [unpublishing, setUnpublishing] = useState({});
  const [imageError, setImageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadOrganizerData();
  }, []);

  const loadOrganizerData = async () => {
    try {
      // Load organizer's hackathons
      const hackathonsResponse = await hackathonAPI.getMyHackathons();
      const hackathonsData = hackathonsResponse.data.hackathons || [];
      setMyHackathons(hackathonsData);
      
      const totalHackathons = hackathonsData.length;
      const activeHackathons = hackathonsData.filter(h => 
        h.status === 'published' || h.status === 'ongoing'
      ).length;
      const pendingHackathons = hackathonsData.filter(h => 
        h.status === 'draft'
      ).length;

      // Calculate total participants and submissions
      let totalParticipants = 0;
      let totalSubmissions = 0;

      for (const hackathon of hackathonsData) {
        try {
          const participantsResponse = await hackathonAPI.getParticipants(hackathon.id);
          totalParticipants += (participantsResponse.data.participants || []).length;
        } catch (error) {
          console.error(`Failed to load participants for hackathon ${hackathon.id}:`, error);
        }

        try {
          const projectsResponse = await projectAPI.getAll({ hackathon_id: hackathon.id, limit: 1000 });
          const projects = projectsResponse.data.projects || [];
          console.log(`📊 Hackathon ${hackathon.id} (${hackathon.name}): Found ${projects.length} projects`);
          totalSubmissions += projects.length;
        } catch (error) {
          console.error(`❌ Failed to load projects for hackathon ${hackathon.id}:`, error);
          console.error(`❌ Error details:`, error.response?.data);
        }
      }

      setStats({
        totalHackathons,
        activeHackathons,
        totalParticipants,
        totalSubmissions,
        pendingHackathons
      });
    } catch (error) {
      console.error('Failed to load organizer data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (hackathonId) => {
    if (!window.confirm('Are you sure you want to publish this hackathon? Once published, participants will be able to register.')) {
      return;
    }

    setPublishing(prev => ({ ...prev, [hackathonId]: true }));
    try {
      const response = await hackathonAPI.publish(hackathonId);
      alert(response.data.message || 'Hackathon published successfully!');
      await loadOrganizerData(); // Reload to update status
    } catch (error) {
      console.error('Failed to publish hackathon:', error);
      alert('Failed to publish: ' + (error.response?.data?.message || error.message));
    } finally {
      setPublishing(prev => ({ ...prev, [hackathonId]: false }));
    }
  };

  const handleUnpublish = async (hackathonId) => {
    if (!window.confirm('Are you sure you want to unpublish this hackathon? It will no longer be visible for registration.')) {
      return;
    }

    setUnpublishing(prev => ({ ...prev, [hackathonId]: true }));
    try {
      const response = await hackathonAPI.unpublish(hackathonId);
      alert(response.data.message || 'Hackathon unpublished successfully!');
      await loadOrganizerData(); // Reload to update status
    } catch (error) {
      console.error('Failed to unpublish hackathon:', error);
      alert('Failed to unpublish: ' + (error.response?.data?.message || error.message));
    } finally {
      setUnpublishing(prev => ({ ...prev, [hackathonId]: false }));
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
    if (path === '/projects/organizer') {
      return location.pathname.startsWith('/projects/organizer');
    }
    if (path === '/organizer/results') {
      return location.pathname === '/organizer/results';
    }
    if (path === '/organizer/conflicts') {
      return location.pathname === '/organizer/conflicts';
    }
    if (path === '/organizer/certificates') {
      return location.pathname === '/organizer/certificates';
    }
    if (path === '/organizer/sponsorships') {
      return location.pathname === '/organizer/sponsorships';
    }
    if (path === '/mentors/manage-hackathon') {
      return location.pathname === '/mentors/manage-hackathon';
    }
    if (path === '/judges/assign-projects') {
      return location.pathname === '/judges/assign-projects';
    }
    if (path === '/judges/criteria') {
      return location.pathname.startsWith('/judges/criteria');
    }
    return location.pathname === path;
  };
  const userInitials = user?.username ? user.username.substring(0, 2).toUpperCase() : 'OR';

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
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-gray-100 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transform transition-transform duration-300 ease-in-out ${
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
                    alt={user?.username || 'Organizer'}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{user?.username || 'Organizer'}</div>
                <div className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 capitalize">{user?.role || 'Organizer'}</div>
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
            to="/hackathons/create"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/hackathons/create') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="font-medium">Create Hackathon</span>
          </Link>

          <Link
            to="/judges/manage"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/judges/manage') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span className="font-medium">Manage Judges</span>
          </Link>

          <Link
            to="/mentors/manage-hackathon"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/mentors/manage-hackathon') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <span className="font-medium">Manage Mentors</span>
          </Link>

          <Link
            to="/teams/manage"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/teams/manage') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="font-medium">Manage Teams</span>
          </Link>

          <Link
            to="/organizer/sponsorships"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/organizer/sponsorships') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">Sponsorships</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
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

        {/* Pending Approval Banner */}
        {isPendingOrganizer && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800 px-4 sm:px-6 py-4">
            <div className="max-w-7xl mx-auto">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                    Account Pending Approval
                  </h3>
                  <p className="mt-1 text-sm text-yellow-700 dark:text-yellow-400">
                    Your organizer account is pending admin approval. You will be able to create and manage hackathons once your account is approved. Please wait for an admin to review your account.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {children ? (
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {children}
          </div>
        ) : (
          /* Dashboard Content */
          <div className="p-4 sm:p-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 lg:mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-[#0999B3] p-4 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">Total Hackathons</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{stats.totalHackathons}</p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
                  <span className="text-xl sm:text-2xl">🏆</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-green-500 p-4 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">Active Hackathons</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{stats.activeHackathons}</p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
                  <span className="text-xl sm:text-2xl">🚀</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-blue-500 p-4 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">Total Participants</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{stats.totalParticipants}</p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
                  <span className="text-xl sm:text-2xl">👥</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border-l-4 border-purple-500 p-4 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">Project Submissions</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{stats.totalSubmissions}</p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
                  <span className="text-xl sm:text-2xl">💻</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Hackathons */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">Recent Hackathons</h2>
              <Link
                to="/profile#hackathons"
                className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] text-xs sm:text-sm font-medium transition-colors"
              >
                View All →
              </Link>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Hackathon</th>
                    <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">Type</th>
                    <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                    <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {myHackathons.slice(0, 5).map((hackathon) => (
                    <tr key={hackathon.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-[#0999B3] rounded-full flex items-center justify-center text-white text-xs font-semibold mr-2 sm:mr-3 flex-shrink-0">
                            {hackathon.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{hackathon.name}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">ID: {hackathon.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap hidden sm:table-cell">
                        <div className="text-xs sm:text-sm text-gray-900 dark:text-white">Hackathon</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Event</div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        {new Date(hackathon.start_date).toLocaleDateString()}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          hackathon.status === 'published' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                          hackathon.status === 'ongoing' ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                          hackathon.status === 'draft' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300' :
                          'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                        }`}>
                          {hackathon.status}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm font-medium">
                        <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
                          <Link to={`/hackathons/${hackathon.id}`} className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#087692] dark:hover:text-[#08819A]">
                            View
                          </Link>
                          {hackathon.status === 'draft' && (
                            <button
                              onClick={() => handlePublish(hackathon.id)}
                              disabled={publishing[hackathon.id]}
                              className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#087692] dark:hover:text-[#08819A] disabled:opacity-50 text-left sm:text-left"
                            >
                              {publishing[hackathon.id] ? 'Publishing...' : 'Publish'}
                            </button>
                          )}
                          {hackathon.status === 'published' && (
                            <button
                              onClick={() => handleUnpublish(hackathon.id)}
                              disabled={unpublishing[hackathon.id]}
                              className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] disabled:opacity-50 text-left sm:text-left"
                            >
                              {unpublishing[hackathon.id] ? 'Unpublishing...' : 'Unpublish'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {myHackathons.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 sm:px-6 py-8 sm:py-12 text-center">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                          <span className="text-xl sm:text-2xl">🏆</span>
                        </div>
                        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mb-4">You haven't created any hackathons yet</p>
                        <Link 
                          to="/hackathons/create"
                          className="bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#087692] text-xs sm:text-sm font-medium transition-colors inline-block"
                        >
                          Create First Hackathon
                        </Link>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 mb-6 lg:mb-8 shadow-sm mt-6 lg:mt-8">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              <Link
                to="/projects/organizer"
                className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  isActive('/projects/organizer')
                    ? 'border-[#0999B3] bg-[#0999B3]/5 dark:bg-[#0999B3]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3]/50 dark:hover:border-[#0999B3]/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive('/projects/organizer')
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">View Projects</div>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Browse all submissions</div>
                </div>
              </Link>

              <Link
                to="/organizer/results"
                className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  isActive('/organizer/results')
                    ? 'border-[#0999B3] bg-[#0999B3]/5 dark:bg-[#0999B3]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3]/50 dark:hover:border-[#0999B3]/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive('/organizer/results')
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">View Results</div>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Check evaluation results</div>
                </div>
              </Link>

              <Link
                to="/organizer/conflicts"
                className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  isActive('/organizer/conflicts')
                    ? 'border-[#0999B3] bg-[#0999B3]/5 dark:bg-[#0999B3]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3]/50 dark:hover:border-[#0999B3]/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive('/organizer/conflicts')
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">View Conflicts</div>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Manage judge conflicts</div>
                </div>
              </Link>

              <Link
                to="/judges/assign-projects"
                className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  isActive('/judges/assign-projects')
                    ? 'border-[#0999B3] bg-[#0999B3]/5 dark:bg-[#0999B3]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3]/50 dark:hover:border-[#0999B3]/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive('/judges/assign-projects')
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">Assign Projects</div>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Assign judges to projects</div>
                </div>
              </Link>

              <Link
                to="/judges/criteria"
                className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  isActive('/judges/criteria')
                    ? 'border-[#0999B3] bg-[#0999B3]/5 dark:bg-[#0999B3]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3]/50 dark:hover:border-[#0999B3]/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive('/judges/criteria')
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">Judging Criteria</div>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Manage evaluation criteria</div>
                </div>
              </Link>

              <Link
                to="/organizer/certificates"
                className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  isActive('/organizer/certificates')
                    ? 'border-[#0999B3] bg-[#0999B3]/5 dark:bg-[#0999B3]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3]/50 dark:hover:border-[#0999B3]/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive('/organizer/certificates')
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">Certificates</div>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Manage certificates</div>
                </div>
              </Link>
            </div>
          </div>
        </div>
        )}
      </main>
    </div>
  );
}