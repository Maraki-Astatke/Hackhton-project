import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { organizerMentorAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ManageMentors() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [mentors, setMentors] = useState([]);
  const [teams, setTeams] = useState([]);
  const [assignedMentors, setAssignedMentors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [assigning, setAssigning] = useState({});

  useEffect(() => {
    if (!isOrganizer) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isOrganizer, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadMentors();
      loadTeams();
      loadAssignedMentors();
    }
  }, [selectedHackathon]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getMyHackathons();
      setHackathons(response.data.hackathons || []);
      if (response.data.hackathons && response.data.hackathons.length > 0) {
        setSelectedHackathon(response.data.hackathons[0].id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setError('Failed to load hackathons');
    }
  };

  const loadMentors = async () => {
    try {
      const response = await organizerMentorAPI.getAllMentors();
      setMentors(response.data.mentors || []);
    } catch (error) {
      console.error('Failed to load mentors:', error);
      setError('Failed to load mentors');
    }
  };

  const loadTeams = async () => {
    if (!selectedHackathon) return;
    try {
      const response = await organizerMentorAPI.getHackathonTeams(selectedHackathon);
      setTeams(response.data.teams || []);
    } catch (error) {
      console.error('Failed to load teams:', error);
      setError('Failed to load teams');
    }
  };

  const loadAssignedMentors = async () => {
    if (!selectedHackathon) {
      setAssignedMentors([]);
      return;
    }
    try {
      const response = await organizerMentorAPI.getHackathonMentors(selectedHackathon);
      setAssignedMentors(response.data.mentors || []);
      setError('');
    } catch (error) {
      console.error('Failed to load assigned mentors:', error);
      if (error.response?.status === 404) {
        setAssignedMentors([]);
      } else {
        setError('Failed to load assigned mentors: ' + (error.response?.data?.message || error.message));
      }
    }
  };

  const handleAssignMentor = async (mentorId, teamId) => {
    if (!selectedHackathon) return;
    setAssigning({ mentorId, teamId });
    setError('');
    setSuccess('');

    try {
      await organizerMentorAPI.assignMentorToTeam({
        mentor_id: mentorId,
        team_id: teamId,
        hackathon_id: selectedHackathon
      });
      setSuccess('Mentor assigned to team successfully!');
      loadAssignedMentors();
      loadTeams(); // Refresh to update mentor count
    } catch (error) {
      console.error('Failed to assign mentor:', error);
      setError(error.response?.data?.message || 'Failed to assign mentor to team');
    } finally {
      setAssigning({});
    }
  };

  const handleRemoveMentor = async (assignmentId) => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await organizerMentorAPI.removeMentorFromTeam(assignmentId);
      setSuccess('Mentor assignment removed successfully!');
      loadAssignedMentors();
      loadTeams();
    } catch (error) {
      console.error('Failed to remove mentor:', error);
      setError(error.response?.data?.message || 'Failed to remove mentor assignment');
    } finally {
      setLoading(false);
    }
  };

  // Get teams with their assigned mentors
  const getTeamMentors = (teamId) => {
    // This would require a new endpoint or we can track assignments
    // For now, we'll show assignment interface per team
    return [];
  };

  if (!isOrganizer) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Manage Mentors</h1>
              <p className="text-gray-600 mt-2">Assign mentors to teams for your hackathons</p>
            </div>
            <Link
              to="/dashboard"
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <p className="text-green-800">{success}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Hackathon Selector */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Hackathon
          </label>
          <select
            value={selectedHackathon || ''}
            onChange={(e) => setSelectedHackathon(parseInt(e.target.value))}
            className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
          >
            {hackathons.map((hackathon) => (
              <option key={hackathon.id} value={hackathon.id}>
                {hackathon.name}
              </option>
            ))}
          </select>
        </div>

        {selectedHackathon && (
          <>
            {/* Assigned Mentors Summary */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Assigned Mentors</h2>
              {assignedMentors.length === 0 ? (
                <p className="text-gray-500">No mentors assigned to this hackathon yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {assignedMentors.map((mentor) => (
                    <div key={mentor.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900">{mentor.username}</h3>
                          <p className="text-sm text-gray-600">{mentor.email}</p>
                          {mentor.assigned_teams_count > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                              {mentor.assigned_teams_count} team{mentor.assigned_teams_count !== 1 ? 's' : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Teams and Mentor Assignment */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Assign Mentors to Teams</h2>
              {teams.length === 0 ? (
                <p className="text-gray-500">No teams registered for this hackathon yet.</p>
              ) : (
                <div className="space-y-6">
                  {teams.map((team) => (
                    <div key={team.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{team.name}</h3>
                          {team.description && (
                            <p className="text-sm text-gray-600 mt-1">{team.description}</p>
                          )}
                          <div className="flex gap-4 mt-2 text-sm text-gray-500">
                            <span>{team.member_count || 0} members</span>
                            {team.mentor_count > 0 && (
                              <span>{team.mentor_count} mentor{team.mentor_count !== 1 ? 's' : ''}</span>
                            )}
                            {team.project_title && (
                              <span className="text-green-600">Has project</span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-200 pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Assign Mentor
                        </label>
                        <div className="flex gap-2">
                          <select
                            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAssignMentor(parseInt(e.target.value), team.id);
                                e.target.value = '';
                              }
                            }}
                            disabled={assigning.teamId === team.id}
                          >
                            <option value="">Select a mentor...</option>
                            {mentors
                              .filter(mentor => {
                                // Filter out already assigned mentors (simplified - would need backend support for exact check)
                                return true;
                              })
                              .map((mentor) => (
                                <option key={mentor.id} value={mentor.id}>
                                  {mentor.username} {mentor.email ? `(${mentor.email})` : ''}
                                </option>
                              ))}
                          </select>
                          {assigning.teamId === team.id && (
                            <div className="flex items-center text-sm text-gray-500">
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-green-600 border-t-transparent mr-2"></div>
                              Assigning...
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {!selectedHackathon && hackathons.length === 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-500">You don't have any hackathons yet. Create one to assign mentors.</p>
            <Link
              to="/hackathons/create"
              className="mt-4 inline-block bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
            >
              Create Hackathon
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

