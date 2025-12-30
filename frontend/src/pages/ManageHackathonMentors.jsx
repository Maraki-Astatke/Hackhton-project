import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { organizerMentorAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ManageHackathonMentors() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [mentors, setMentors] = useState([]);
  const [assignedMentors, setAssignedMentors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
      loadAssignedMentors();
    }
  }, [selectedHackathon]);

  // Clear success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess('');
      }, 3000);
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

  const handleAssignMentor = async (mentorId) => {
    if (!selectedHackathon) return;
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await organizerMentorAPI.assignMentorToHackathon({
        hackathon_id: selectedHackathon,
        mentor_id: mentorId
      });
      setSuccess('Mentor assigned to hackathon successfully!');
      loadAssignedMentors();
    } catch (error) {
      console.error('Failed to assign mentor:', error);
      setError(error.response?.data?.message || 'Failed to assign mentor to hackathon');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMentor = async (mentorId) => {
    if (!selectedHackathon) return;
    if (!window.confirm('Are you sure you want to remove this mentor from the hackathon?')) {
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await organizerMentorAPI.removeMentorFromHackathon(selectedHackathon, mentorId);
      setSuccess('Mentor removed from hackathon successfully!');
      loadAssignedMentors();
    } catch (error) {
      console.error('Failed to remove mentor:', error);
      setError(error.response?.data?.message || 'Failed to remove mentor from hackathon');
    } finally {
      setLoading(false);
    }
  };

  // Filter out already assigned mentors
  const availableMentors = mentors.filter(
    mentor => !assignedMentors.some(assigned => assigned.id === mentor.id)
  );

  if (!isOrganizer) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage Hackathon Mentors</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Assign mentors to your hackathons</p>
            </div>
            <Link
              to="/dashboard"
              className="bg-gray-600 dark:bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-6">
            <p className="text-green-800 dark:text-green-300">{success}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Hackathon Selector */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Hackathon
          </label>
          <select
            value={selectedHackathon || ''}
            onChange={(e) => setSelectedHackathon(parseInt(e.target.value))}
            className="w-full md:w-auto px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
          >
            {hackathons.map((hackathon) => (
              <option key={hackathon.id} value={hackathon.id}>
                {hackathon.name}
              </option>
            ))}
          </select>
        </div>

        {selectedHackathon && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Available Mentors */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Available Mentors</h2>
                <span className="text-sm text-gray-500 dark:text-gray-400">{availableMentors.length} available</span>
              </div>
              
              {availableMentors.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p>All mentors are already assigned to this hackathon.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {availableMentors.map((mentor) => (
                    <div
                      key={mentor.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] dark:hover:border-[#0AB3D0] transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white">{mentor.username}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{mentor.email}</p>
                          {mentor.bio && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{mentor.bio}</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleAssignMentor(mentor.id)}
                          disabled={loading}
                          className="ml-4 bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#077A8F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                        >
                          {loading ? 'Assigning...' : 'Assign'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assigned Mentors */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Assigned Mentors</h2>
                <span className="text-sm text-[#0999B3] dark:text-[#0AB3D0] font-medium">
                  {assignedMentors.length} assigned
                </span>
              </div>
              
              {assignedMentors.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p>No mentors assigned to this hackathon yet.</p>
                  <p className="text-sm mt-2">Assign mentors from the left panel.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {assignedMentors.map((mentor) => (
                    <div
                      key={mentor.id}
                      className="border border-[#0999B3]/20 dark:border-[#0AB3D0]/30 rounded-lg p-4 bg-[#0999B3]/5 dark:bg-[#0AB3D0]/10"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white">{mentor.username}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{mentor.email}</p>
                          {mentor.assigned_teams_count > 0 && (
                            <p className="text-xs text-[#0999B3] dark:text-[#0AB3D0] mt-1">
                              {mentor.assigned_teams_count} team{mentor.assigned_teams_count !== 1 ? 's' : ''} assigned
                            </p>
                          )}
                          {mentor.assigned_at && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Assigned {new Date(mentor.assigned_at).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => handleRemoveMentor(mentor.id)}
                          disabled={loading}
                          className="ml-4 bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#08819A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {!selectedHackathon && hackathons.length === 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">You don't have any hackathons yet. Create one to assign mentors.</p>
            <Link
              to="/hackathons/create"
              className="mt-4 inline-block bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F]"
            >
              Create Hackathon
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

