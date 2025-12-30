// src/pages/ParticipantSessions.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { participantAPI, hackathonAPI, getImageUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import ParticipantDashboard from '../components/dashboards/ParticipantDashboard';
import React from 'react';

export default function ParticipantSessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    hackathon_id: ''
  });
  const [hackathons, setHackathons] = useState([]);

  useEffect(() => {
    loadHackathons();
  }, []);

  useEffect(() => {
    loadSessions();
  }, [filters]);

  const loadHackathons = async () => {
    try {
      // Load all hackathons the participant is registered for
      const response = await hackathonAPI.getMyRegistrations();
      const registrations = response.data.registrations || [];
      // Map registrations to hackathon format
      const hackathonsList = registrations.map(registration => ({
        id: String(registration.hackathon_id),
        name: registration.hackathon_name
      }));
      setHackathons(hackathonsList);
    } catch (err) {
      console.error('Failed to load hackathons:', err);
      setHackathons([]);
    }
  };

  const loadSessions = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {
        limit: 50,
        ...(filters.status && { status: filters.status }),
        ...(filters.hackathon_id && filters.hackathon_id !== '' && { 
          hackathon_id: parseInt(filters.hackathon_id, 10) 
        })
      };
      const response = await participantAPI.getSessions(params);
      setSessions(response.data.sessions || []);
    } catch (err) {
      console.error('Failed to load sessions:', err);
      setError(err.response?.data?.message || 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
      in_progress: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
      completed: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200',
      cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
    };
    return badges[status] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
  };

  return (
    <ParticipantDashboard>
      <div className="space-y-4 sm:space-y-5 md:space-y-6">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2">
            My Mentoring Sessions
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            View mentoring sessions from your assigned mentors
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              >
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Hackathon
              </label>
              <select
                value={filters.hackathon_id || ''}
                onChange={(e) => {
                  const newHackathonId = e.target.value;
                  setFilters(prev => ({ ...prev, hackathon_id: newHackathonId }));
                }}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              >
                <option value="">All Hackathons</option>
                {hackathons.length > 0 ? (
                  hackathons.map((hackathon) => (
                    <option key={hackathon.id} value={hackathon.id}>
                      {hackathon.name}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>No hackathons available</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 sm:p-4">
            <p className="text-sm sm:text-base text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12 sm:py-16">
            <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12 sm:py-16 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <span className="text-2xl sm:text-3xl text-gray-400">💬</span>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-1 sm:mb-2">No sessions found</h3>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
              No mentoring sessions from your assigned mentors match your current filters.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:shadow-lg transition-all duration-200"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start mb-4 gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">
                        {session.title}
                      </h3>
                      <span className={`text-xs px-2 sm:px-3 py-1 rounded-full ${getStatusBadge(session.status)}`}>
                        {session.status.replace('_', ' ')}
                      </span>
                    </div>
                    {session.description && (
                      <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-3">
                        {session.description}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Team:</span>
                        <Link
                          to={`/teams/${session.team.id}`}
                          className="text-[#0999B3] hover:text-[#087692] hover:underline"
                        >
                          {session.team.name}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Hackathon:</span>
                        <Link
                          to={`/hackathons/${session.hackathon.id}`}
                          className="text-[#0999B3] hover:text-[#087692] hover:underline"
                        >
                          {session.hackathon.name}
                        </Link>
                      </div>
                      {session.project && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Project:</span>
                          <span>{session.project.name}</span>
                        </div>
                      )}
                      {session.mentor && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Mentor:</span>
                          <div className="flex items-center gap-2">
                            {session.mentor.profilePicture && (
                              <img
                                src={getImageUrl(session.mentor.profilePicture)}
                                alt={session.mentor.username}
                                className="w-5 h-5 rounded-full object-cover"
                              />
                            )}
                            <span>{session.mentor.username}</span>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Duration:</span>
                        <span>{session.durationMinutes || 60} minutes</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Scheduled:</span>
                        <span>{formatDate(session.scheduledAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                {session.meetingLink && (
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <a
                      href={session.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#087692] transition-colors text-sm font-medium"
                    >
                      <span>Join Session</span>
                      <span>→</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </ParticipantDashboard>
  );
}

