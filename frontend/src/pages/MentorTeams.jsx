import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mentorAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function MentorTeams() {
  const { isMentor } = useAuth();
  const [teams, setTeams] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: 'active',
    hackathon_id: ''
  });

  useEffect(() => {
    if (!isMentor) {
      setError('Access denied. Mentor role required.');
      setLoading(false);
      return;
    }

    fetchHackathons();
    fetchTeams();
  }, [isMentor, filters]);

  const fetchHackathons = async () => {
    try {
      const response = await mentorAPI.getMyHackathons();
      setHackathons(response.data.hackathons || []);
    } catch (err) {
      console.error('Error fetching assigned hackathons:', err);
      // Don't set error here, just log it - teams can still be loaded
    }
  };

  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.hackathon_id) params.hackathon_id = filters.hackathon_id;

      const response = await mentorAPI.getAssignedTeams(params);
      setTeams(response.data.teams || []);
    } catch (err) {
      console.error('Error fetching assigned teams:', err);
      setError(err.response?.data?.message || 'Failed to load assigned teams');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      active: 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0BB3D1]',
      completed: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300',
      cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[status] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  if (!isMentor) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <p className="text-red-800 dark:text-red-300">Access denied. Mentor role required.</p>
            <Link to="/dashboard" className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 underline mt-2 inline-block">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Assigned Teams</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">View and manage all teams you are mentoring</p>
            </div>
            <Link
              to="/dashboard"
              className="bg-gray-600 dark:bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Stats Summary */}
        {!loading && teams.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {teams.length}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Teams</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {teams.filter(t => t.status === 'active').length}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Active</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {teams.filter(t => t.status === 'completed').length}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {teams.filter(t => t.project).length}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">With Projects</p>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Assignment Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hackathon</label>
              <select
                value={filters.hackathon_id}
                onChange={(e) => setFilters({ ...filters, hackathon_id: e.target.value })}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              >
                <option value="">All Hackathons</option>
                {hackathons.map((hackathon) => (
                  <option key={hackathon.hackathon_id} value={hackathon.hackathon_id}>
                    {hackathon.hackathon_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => setFilters({ status: 'active', hackathon_id: '' })}
                className="w-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        )}

        {/* Teams List */}
        {!loading && !error && (
          <>
            {teams.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-4xl text-gray-400 dark:text-gray-500">👥</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Teams Assigned</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  {Object.values(filters).some(f => f) 
                    ? 'No teams match your current filters.' 
                    : 'You don\'t have any teams assigned to you yet.'}
                </p>
                {Object.values(filters).some(f => f) && (
                  <button
                    onClick={() => setFilters({ status: 'active', hackathon_id: '' })}
                    className="text-[#0999B3] dark:text-[#0BB3D1] hover:text-[#08819A] dark:hover:text-[#0999B3] font-medium"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {teams.map((assignment) => (
                  <div
                    key={assignment.assignmentId}
                    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                  >
                    {/* Team Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{assignment.team.name}</h3>
                          {getStatusBadge(assignment.status)}
                        </div>
                        {assignment.team.description && (
                          <p className="text-gray-600 dark:text-gray-400 text-sm mb-3 line-clamp-2">
                            {assignment.team.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Team Info */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">Hackathon:</span>
                        <span className="font-medium text-gray-900 dark:text-white">{assignment.hackathon.name}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">Members:</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {assignment.team.memberCount} member{assignment.team.memberCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">Assigned:</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {formatDate(assignment.assignedAt)}
                        </span>
                      </div>
                    </div>

                    {/* Project Info */}
                    {assignment.project && (
                      <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">📁 Project:</span>
                          <Link
                            to={`/projects/${assignment.project.id}`}
                            className="text-sm text-[#0999B3] dark:text-[#0BB3D1] hover:text-[#08819A] dark:hover:text-[#0999B3] font-medium"
                          >
                            {assignment.project.name}
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4 flex gap-2">
                      <Link
                        to={`/teams/${assignment.team.id}`}
                        className="flex-1 bg-[#0999B3] dark:bg-[#0BB3D1] text-white text-center px-4 py-2 rounded-lg hover:bg-[#08819A] dark:hover:bg-[#0999B3] transition-colors font-medium"
                      >
                        View Team
                      </Link>
                      {assignment.project && (
                        <Link
                          to={`/projects/${assignment.project.id}`}
                          className="flex-1 bg-blue-600 dark:bg-blue-700 text-white text-center px-4 py-2 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium"
                        >
                          View Project
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

