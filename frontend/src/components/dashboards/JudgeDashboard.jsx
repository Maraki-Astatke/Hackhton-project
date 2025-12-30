import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { judgingAPI, getImageUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import React from 'react';

export default function JudgeDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    assignedProjects: 0,
    evaluatedProjects: 0,
    pendingEvaluations: 0,
    averageScore: 0
  });
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadJudgeData();
  }, []);

  const loadJudgeData = async () => {
    try {
      setLoading(true);
      
      // Fetch assignments from backend
      const response = await judgingAPI.getMyAssignments();
      const assignmentsData = response.data.assignments || [];
      
      // Process assignments - ensure tech_stack is properly formatted
      const processedAssignments = assignmentsData.map(assignment => ({
        ...assignment,
        tech_stack: Array.isArray(assignment.tech_stack) 
          ? assignment.tech_stack 
          : assignment.tech_stack || []
      }));
      
      setAssignments(processedAssignments);
      
      // Calculate stats from real data
      const assignedProjects = processedAssignments.length;
      const evaluatedProjects = processedAssignments.filter(a => 
        a.evaluation_status === 'completed'
      ).length;
      const pendingEvaluations = assignedProjects - evaluatedProjects;
      
      // Calculate average score from completed evaluations
      const completedEvaluations = processedAssignments.filter(a => 
        a.evaluation_status === 'completed' && a.average_score !== null
      );
      const averageScore = completedEvaluations.length > 0
        ? Math.round(
            completedEvaluations.reduce((sum, a) => sum + parseFloat(a.average_score || 0), 0) / 
            completedEvaluations.length
          )
        : 0;
      
      setStats({
        assignedProjects,
        evaluatedProjects,
        pendingEvaluations,
        averageScore
      });
    } catch (error) {
      console.error('Failed to load judge data:', error);
      // Set empty state on error
      setAssignments([]);
      setStats({
        assignedProjects: 0,
        evaluatedProjects: 0,
        pendingEvaluations: 0,
        averageScore: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const userInitials = user?.username ? user.username.substring(0, 2).toUpperCase() : 'JU';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-t-transparent" style={{ borderColor: '#0999B3' }}></div>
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
                    alt={user?.username || 'Judge'}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{user?.username || 'Judge'}</div>
                <div className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 capitalize">{user?.role || 'Judge'}</div>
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
            to="/judging/my-assignments"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/judging/my-assignments') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span className="font-medium">My Assignments</span>
          </Link>

          <Link
            to="/judging/guidelines"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/judging/guidelines') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span className="font-medium">Judging Guidelines</span>
          </Link>

          <Link
            to="/judging/conflicts"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/judging/conflicts') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
            <span className="font-medium">Declare Conflicts</span>
          </Link>

          <Link
            to="/judging/results"
            className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
              isActive('/judging/results') 
                ? 'bg-[#0999B3] text-white shadow-md' 
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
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

        <div className="p-4 sm:p-6 space-y-6 lg:space-y-8">
          {/* Welcome Header */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Welcome back, {user?.username || 'Judge'}! ⚖️
            </h1>
            <p className="mt-2 text-sm sm:text-base text-gray-600 dark:text-gray-400">
              Evaluate innovative projects, provide constructive feedback, and help identify the best solutions.
            </p>
          </div>

          {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center mr-3 sm:mr-4 flex-shrink-0 bg-[#E6F5F8] dark:bg-[#0999B3]/20">
              <span className="text-lg sm:text-xl text-[#0999B3]">📋</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Assigned Projects</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{stats.assignedProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center mr-3 sm:mr-4 flex-shrink-0 bg-[#E6F5F8] dark:bg-[#0999B3]/20">
              <span className="text-lg sm:text-xl text-[#0999B3]">✅</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Evaluated</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{stats.evaluatedProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center mr-3 sm:mr-4 flex-shrink-0 bg-[#E6F5F8] dark:bg-[#0999B3]/20">
              <span className="text-lg sm:text-xl text-[#0999B3]">⏳</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Pending</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{stats.pendingEvaluations}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center mr-3 sm:mr-4 flex-shrink-0 bg-[#E6F5F8] dark:bg-[#0999B3]/20">
              <span className="text-lg sm:text-xl text-[#0999B3]">⭐</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Avg. Score</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{stats.averageScore}%</p>
            </div>
          </div>
        </div>
      </div>

          {/* Current Assignments */}
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-2">
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Current Assignments</h3>
            <Link to="/judging/my-assignments" className="text-xs sm:text-sm font-medium text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A]">
              View All
            </Link>
          </div>
          
          <div className="space-y-3 sm:space-y-4">
            {assignments.slice(0, 5).map((assignment) => (
              <div key={assignment.evaluation_id} className="rounded-lg p-3 sm:p-4 transition-colors border border-gray-200 dark:border-gray-700 hover:border-[#0999B3] dark:hover:border-[#0999B3]">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start mb-2 gap-2">
                  <h4 className="font-semibold text-sm sm:text-base flex-1 min-w-0 text-gray-900 dark:text-white">{assignment.project_title}</h4>
                  <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${
                    assignment.evaluation_status === 'completed' 
                      ? 'bg-[#E6F5F8] dark:bg-[#0999B3]/20 text-[#077A8F] dark:text-[#0999B3]' 
                      : assignment.evaluation_status === 'assigned'
                      ? 'bg-[#B3E5ED] dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]'
                      : 'bg-[#E6F5F8] dark:bg-[#0999B3]/20 text-[#077A8F] dark:text-[#0999B3]'
                  }`}>
                    {assignment.evaluation_status}
                  </span>
                </div>
                <p className="text-xs sm:text-sm mb-2 line-clamp-2 text-gray-600 dark:text-gray-300">{assignment.project_description}</p>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 sm:gap-0 text-xs sm:text-sm mb-3 text-gray-500 dark:text-gray-400">
                  <span className="truncate">Team: {assignment.team_name}</span>
                  <span className="truncate">Hackathon: {assignment.hackathon_name}</span>
                </div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mt-3">
                  <div className="flex flex-wrap gap-2">
                    {assignment.tech_stack?.slice(0, 3).map((tech, index) => (
                      <span key={index} className="text-xs px-2 py-1 rounded bg-[#E6F5F8] dark:bg-[#0999B3]/20 text-[#077A8F] dark:text-[#0999B3]">
                        {tech.technology}
                      </span>
                    ))}
                  </div>
                  <Link 
                    to={`/judging/evaluations/${assignment.evaluation_id}`}
                    className="text-white px-3 py-1.5 rounded text-xs sm:text-sm transition-colors w-full sm:w-auto text-center bg-[#0999B3] hover:bg-[#077A8F]"
                  >
                    {assignment.evaluation_status === 'completed' ? 'Review' : 'Evaluate'}
                  </Link>
                </div>
              </div>
            ))}
            
            {assignments.length === 0 && (
              <div className="text-center py-6 sm:py-8">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-[#E6F5F8] dark:bg-[#0999B3]/20">
                  <span className="text-xl sm:text-2xl text-[#0999B3]">⚖️</span>
                </div>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">No assignments yet</p>
                <p className="text-xs sm:text-sm mt-1 text-gray-500 dark:text-gray-500">You'll be assigned projects when hackathons begin</p>
              </div>
            )}
          </div>
          </div>

          {/* Evaluation Progress */}
          {assignments.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
              <h4 className="font-semibold mb-3 text-sm sm:text-base text-gray-900 dark:text-white">Evaluation Progress</h4>
              <div className="w-full rounded-full h-2 bg-gray-200 dark:bg-gray-700">
                <div 
                  className="h-2 rounded-full transition-all duration-300 bg-[#0999B3]"
                  style={{ 
                    width: `${stats.assignedProjects > 0 ? (stats.evaluatedProjects / stats.assignedProjects) * 100 : 0}%`
                  }}
                ></div>
              </div>
              <p className="text-xs sm:text-sm mt-2 text-center text-gray-600 dark:text-gray-400">
                {stats.evaluatedProjects} of {stats.assignedProjects} completed
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

