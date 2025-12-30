import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mentorAPI, hackathonAPI, teamAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function MentorSessionsEnhanced() {
  const { isMentor, loading: authLoading, user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [assignedTeams, setAssignedTeams] = useState([]);
  const [teamsForSelectedHackathon, setTeamsForSelectedHackathon] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    hackathon_id: ''
  });
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [editingSession, setEditingSession] = useState(null);
  
  // Form states
  const [sessionForm, setSessionForm] = useState({
    team_id: '',
    hackathon_id: '',
    title: '',
    description: '',
    scheduled_at: '',
    duration_minutes: 60,
    meeting_link: ''
  });
  
  const [feedbackForm, setFeedbackForm] = useState({
    team_id: '',
    session_id: '',
    project_id: '',
    feedback_type: 'general',
    feedback_text: '',
    rating: null
  });

  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) {
      return;
    }

    // Check if user is a mentor after auth has loaded
    if (!isMentor) {
      setError('Access denied. Mentor role required.');
      setLoading(false);
      return;
    }

    fetchSessions();
    fetchAssignedTeams();
    fetchHackathons();
  }, [isMentor, authLoading, filters]);


  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.hackathon_id) params.hackathon_id = filters.hackathon_id;

      const response = await mentorAPI.getAllSessions(params);
      setSessions(response.data.sessions || []);
    } catch (err) {
      console.error('Error fetching sessions:', err);
      setError(err.response?.data?.message || 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignedTeams = async () => {
    try {
      const response = await mentorAPI.getAssignedTeams({ status: 'active' });
      const teams = response.data.teams || [];
      setAssignedTeams(teams);
    } catch (err) {
      console.error('Error fetching assigned teams:', err);
    }
  };

  const fetchTeamsForHackathon = async (hackathonId) => {
    if (!hackathonId) {
      setTeamsForSelectedHackathon([]);
      return;
    }
    
    try {
      const response = await mentorAPI.getAssignedTeams({ 
        status: 'active',
        hackathon_id: hackathonId 
      });
      const teams = (response.data.teams || []).map(assignment => assignment.team);
      setTeamsForSelectedHackathon(teams);
    } catch (err) {
      console.error('Error fetching teams for hackathon:', err);
      setTeamsForSelectedHackathon([]);
    }
  };

  const fetchHackathons = async () => {
    try {
      const response = await mentorAPI.getMyHackathons();
      // Transform the response to match the expected format
      const hackathonsList = (response.data.hackathons || []).map(h => ({
        id: h.hackathon_id, // Keep as is (will be converted to string in select)
        name: h.hackathon_name
      }));
      setHackathons(hackathonsList);
    } catch (err) {
      console.error('Error fetching hackathons:', err);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      await mentorAPI.createSession(sessionForm);
      setSuccess('Session created successfully!');
      setShowCreateModal(false);
      setSessionForm({
        team_id: '',
        hackathon_id: '',
        title: '',
        description: '',
        scheduled_at: '',
        duration_minutes: 60,
        meeting_link: ''
      });
      fetchSessions();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create session');
    }
  };

  const handleUpdateStatus = async (sessionId, newStatus) => {
    try {
      setError(null);
      await mentorAPI.updateSessionStatus(sessionId, newStatus);
      setSuccess('Session status updated!');
      fetchSessions();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleUpdateSession = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      await mentorAPI.updateSession(editingSession.id, {
        notes: editingSession.notes,
        meeting_link: editingSession.meetingLink,
        title: editingSession.title,
        description: editingSession.description
      });
      setSuccess('Session updated successfully!');
      setShowEditModal(false);
      setEditingSession(null);
      fetchSessions();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update session');
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      await mentorAPI.submitFeedback(feedbackForm);
      setSuccess('Feedback submitted successfully!');
      setShowFeedbackModal(false);
      setFeedbackForm({
        team_id: '',
        session_id: '',
        project_id: '',
        feedback_type: 'general',
        feedback_text: '',
        rating: null
      });
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit feedback');
    }
  };

  const openEditModal = (session) => {
    setEditingSession({
      ...session,
      notes: session.notes || '',
      meetingLink: session.meetingLink || ''
    });
    setShowEditModal(true);
  };

  const openFeedbackModal = (session) => {
    setFeedbackForm({
      team_id: session.team.id,
      session_id: session.id,
      project_id: session.project?.id || '',
      feedback_type: 'general',
      feedback_text: '',
      rating: null
    });
    setSelectedSession(session);
    setShowFeedbackModal(true);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not scheduled';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const formatDateInput = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      scheduled: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
      in_progress: 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0BB3D1]',
      completed: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300',
      cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[status] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'}`}>
        {status.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  // Fetch teams when hackathon is selected in the form
  useEffect(() => {
    if (!authLoading && isMentor) {
      if (sessionForm.hackathon_id) {
        fetchTeamsForHackathon(sessionForm.hackathon_id);
      } else {
        setTeamsForSelectedHackathon([]);
      }
    }
  }, [sessionForm.hackathon_id, isMentor, authLoading]);

  // Show loading while auth is being checked
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  // Show access denied if not a mentor (after auth has loaded)
  if (!isMentor) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <p className="text-red-800 dark:text-red-300">Access denied. Mentor role required.</p>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Your current role: {user?.role || 'Not set'}</p>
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Mentoring Sessions</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">View and manage all your mentoring sessions</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-[#0999B3] dark:bg-[#0BB3D1] text-white px-4 py-2 rounded-lg hover:bg-[#08819A] dark:hover:bg-[#0999B3] transition-colors"
              >
                + Create Session
              </button>
              <Link
                to="/dashboard"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/50 rounded-lg p-4 mb-6">
            <p className="text-[#0999B3] dark:text-[#0BB3D1]">{success}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              >
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hackathon ID</label>
              <input
                type="text"
                value={filters.hackathon_id}
                onChange={(e) => setFilters({ ...filters, hackathon_id: e.target.value })}
                placeholder="Filter by hackathon ID"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => setFilters({ status: '', hackathon_id: '' })}
                className="w-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        )}

        {/* Sessions List */}
        {!loading && (
          <>
            {sessions.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-4xl text-gray-400 dark:text-gray-500">📅</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Sessions Found</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  {Object.values(filters).some(f => f) 
                    ? 'No sessions match your current filters.' 
                    : 'You don\'t have any mentoring sessions yet.'}
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-[#0999B3] dark:bg-[#0BB3D1] text-white px-6 py-2 rounded-lg hover:bg-[#08819A] dark:hover:bg-[#0999B3] transition-colors"
                >
                  Create Your First Session
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{session.title}</h3>
                          {getStatusBadge(session.status)}
                        </div>
                        {session.description && (
                          <p className="text-gray-600 dark:text-gray-400 mb-3">{session.description}</p>
                        )}
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                          <span>
                            <span className="font-medium">Team:</span>{' '}
                            <Link to={`/teams/${session.team.id}`} className="text-[#0999B3] dark:text-[#0BB3D1] hover:text-[#08819A] dark:hover:text-[#0999B3] hover:underline">
                              {session.team.name}
                            </Link>
                          </span>
                          {session.project && (
                            <span>
                              <span className="font-medium">Project:</span>{' '}
                              <Link to={`/projects/${session.project.id}`} className="text-[#0999B3] dark:text-[#0BB3D1] hover:text-[#08819A] dark:hover:text-[#0999B3] hover:underline">
                                {session.project.name}
                              </Link>
                            </span>
                          )}
                          <span>
                            <span className="font-medium">Hackathon:</span> {session.hackathon.name}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4 md:mt-0">
                        {session.status === 'scheduled' && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(session.id, 'in_progress')}
                              className="bg-[#0999B3] text-white px-3 py-1 rounded text-sm hover:bg-[#08819A]"
                            >
                              Start
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(session.id, 'cancelled')}
                              className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {session.status === 'in_progress' && (
                          <button
                            onClick={() => handleUpdateStatus(session.id, 'completed')}
                            className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(session)}
                          className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700"
                        >
                          Edit
                        </button>
                        {session.status === 'completed' && (
                          <button
                            onClick={() => openFeedbackModal(session)}
                            className="bg-[#0999B3] text-white px-3 py-1 rounded text-sm hover:bg-[#08819A]"
                          >
                            Feedback
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Scheduled:</span>
                          <span className="ml-2 text-gray-600 dark:text-gray-400">{formatDate(session.scheduledAt)}</span>
                        </div>
                        {session.durationMinutes && (
                          <div>
                            <span className="font-medium text-gray-700 dark:text-gray-300">Duration:</span>
                            <span className="ml-2 text-gray-600 dark:text-gray-400">{session.durationMinutes} minutes</span>
                          </div>
                        )}
                        {session.meetingLink && (
                          <div className="md:col-span-2">
                            <a
                              href={session.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#0999B3] dark:text-[#0BB3D1] hover:text-[#08819A] dark:hover:text-[#0999B3] font-medium inline-flex items-center"
                            >
                              <span className="mr-2">🔗</span>
                              Join Meeting
                            </a>
                          </div>
                        )}
                        {session.notes && (
                          <div className="md:col-span-2">
                            <span className="font-medium text-gray-700 dark:text-gray-300">Notes:</span>
                            <p className="mt-1 text-gray-600 dark:text-gray-400">{session.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Create Session Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Create New Session</h2>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    ✕
                  </button>
                </div>
                <form onSubmit={handleCreateSession} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hackathon</label>
                    <select
                      required
                      value={sessionForm.hackathon_id}
                      onChange={(e) => {
                        const hackathonId = e.target.value;
                        setSessionForm({ ...sessionForm, hackathon_id: hackathonId, team_id: '' });
                        // Teams will be fetched via useEffect when hackathon_id changes
                      }}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">Select Hackathon</option>
                      {hackathons.map((hackathon) => (
                        <option key={hackathon.id} value={hackathon.id}>
                          {hackathon.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Team</label>
                    <select
                      required
                      value={sessionForm.team_id}
                      onChange={(e) => setSessionForm({ ...sessionForm, team_id: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      disabled={!sessionForm.hackathon_id}
                    >
                      <option value="">Select Team</option>
                      {teamsForSelectedHackathon.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                    {sessionForm.hackathon_id && teamsForSelectedHackathon.length === 0 && (
                      <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-800 font-medium">
                          No teams in this hackathon yet
                        </p>
                        <p className="text-xs text-blue-700 mt-1">
                          Teams will appear here automatically once participants register and join teams for this hackathon.
                        </p>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Title *</label>
                    <input
                      type="text"
                      required
                      value={sessionForm.title}
                      onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="e.g., Technical Review Session"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                    <textarea
                      value={sessionForm.description}
                      onChange={(e) => setSessionForm({ ...sessionForm, description: e.target.value })}
                      rows={3}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="What will this session cover?"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Scheduled Date & Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={sessionForm.scheduled_at}
                        onChange={(e) => setSessionForm({ ...sessionForm, scheduled_at: e.target.value })}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Duration (minutes)</label>
                      <input
                        type="number"
                        value={sessionForm.duration_minutes}
                        onChange={(e) => setSessionForm({ ...sessionForm, duration_minutes: parseInt(e.target.value) || 60 })}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        min="15"
                        step="15"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Meeting Link</label>
                    <input
                      type="url"
                      value={sessionForm.meeting_link}
                      onChange={(e) => setSessionForm({ ...sessionForm, meeting_link: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="https://meet.google.com/..."
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#08819A]"
                    >
                      Create Session
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Edit Session Modal */}
        {showEditModal && editingSession && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Session</h2>
                  <button
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingSession(null);
                    }}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    ✕
                  </button>
                </div>
                <form onSubmit={handleUpdateSession} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Title</label>
                    <input
                      type="text"
                      value={editingSession.title}
                      onChange={(e) => setEditingSession({ ...editingSession, title: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                    <textarea
                      value={editingSession.description || ''}
                      onChange={(e) => setEditingSession({ ...editingSession, description: e.target.value })}
                      rows={3}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Meeting Link</label>
                    <input
                      type="url"
                      value={editingSession.meetingLink || ''}
                      onChange={(e) => setEditingSession({ ...editingSession, meetingLink: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="https://meet.google.com/..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
                    <textarea
                      value={editingSession.notes || ''}
                      onChange={(e) => setEditingSession({ ...editingSession, notes: e.target.value })}
                      rows={4}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="Add session notes, key discussion points, action items..."
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false);
                        setEditingSession(null);
                      }}
                      className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#08819A]"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Feedback Modal */}
        {showFeedbackModal && selectedSession && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Submit Feedback</h2>
                  <button
                    onClick={() => {
                      setShowFeedbackModal(false);
                      setSelectedSession(null);
                    }}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    ✕
                  </button>
                </div>
                <form onSubmit={handleSubmitFeedback} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Feedback Type</label>
                    <select
                      value={feedbackForm.feedback_type}
                      onChange={(e) => setFeedbackForm({ ...feedbackForm, feedback_type: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="general">General</option>
                      <option value="technical">Technical</option>
                      <option value="design">Design</option>
                      <option value="presentation">Presentation</option>
                      <option value="improvement">Areas for Improvement</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Feedback *</label>
                    <textarea
                      required
                      value={feedbackForm.feedback_text}
                      onChange={(e) => setFeedbackForm({ ...feedbackForm, feedback_text: e.target.value })}
                      rows={6}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="Provide detailed feedback for the team..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Rating (Optional)</label>
                    <select
                      value={feedbackForm.rating || ''}
                      onChange={(e) => setFeedbackForm({ ...feedbackForm, rating: e.target.value ? parseInt(e.target.value) : null })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">No rating</option>
                      <option value="1">1 - Needs Improvement</option>
                      <option value="2">2 - Below Average</option>
                      <option value="3">3 - Average</option>
                      <option value="4">4 - Good</option>
                      <option value="5">5 - Excellent</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowFeedbackModal(false);
                        setSelectedSession(null);
                      }}
                      className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#08819A]"
                    >
                      Submit Feedback
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

