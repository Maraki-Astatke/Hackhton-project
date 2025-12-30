// src/pages/ParticipantMentorAvailability.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { participantAPI, hackathonAPI, getImageUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import ParticipantDashboard from '../components/dashboards/ParticipantDashboard';
import React from 'react';

export default function ParticipantMentorAvailability() {
  const { user } = useAuth();
  const [mentors, setMentors] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadHackathons();
  }, []);

  useEffect(() => {
    if (selectedHackathon) {
      loadMentorAvailability();
    } else {
      loadMentorAvailability();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getMyRegistrations();
      setHackathons(response.data.registrations || []);
    } catch (err) {
      console.error('Failed to load hackathons:', err);
    }
  };

  const loadMentorAvailability = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = selectedHackathon ? { hackathon_id: selectedHackathon } : {};
      const response = await participantAPI.getMentorAvailability(params);
      setMentors(response.data.mentors || []);
    } catch (err) {
      console.error('Failed to load mentor availability:', err);
      setError(err.response?.data?.message || 'Failed to load mentor availability');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    // Time is in HH:MM:SS format, extract HH:MM
    return timeString.substring(0, 5);
  };

  return (
    <ParticipantDashboard>
      <div className="space-y-4 sm:space-y-5 md:space-y-6">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2">
            My Assigned Mentor Availability
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            View availability of mentors assigned to your teams
          </p>
        </div>

        {/* Filter */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by Hackathon
            </label>
            <select
              value={selectedHackathon}
              onChange={(e) => setSelectedHackathon(e.target.value)}
              className="w-full sm:w-auto px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
            >
              <option value="">All Hackathons</option>
              {hackathons.map((hackathon) => (
                <option key={hackathon.hackathon_id} value={hackathon.hackathon_id}>
                  {hackathon.hackathon_name}
                </option>
              ))}
            </select>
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
        ) : mentors.length === 0 ? (
          <div className="text-center py-12 sm:py-16 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <span className="text-2xl sm:text-3xl text-gray-400">👥</span>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-1 sm:mb-2">No assigned mentors</h3>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
              {selectedHackathon ? 'No mentors are currently assigned to your teams for this hackathon.' : 'No mentors are currently assigned to your teams.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {mentors.map((mentor) => (
              <div
                key={`${mentor.id}-${mentor.hackathon.id}`}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 hover:shadow-lg transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {mentor.profilePicture ? (
                      <img
                        src={getImageUrl(mentor.profilePicture)}
                        alt={mentor.username}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#0999B3] flex items-center justify-center text-white font-semibold text-lg sm:text-xl flex-shrink-0">
                        {mentor.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-base sm:text-lg truncate">
                        {mentor.username}
                      </h3>
                      <div className="space-y-1">
                        <Link
                          to={`/hackathons/${mentor.hackathon.id}`}
                          className="text-xs sm:text-sm text-[#0999B3] hover:text-[#087692] hover:underline truncate block"
                        >
                          {mentor.hackathon.name}
                        </Link>
                        {mentor.team && (
                          <Link
                            to={`/teams/${mentor.team.id}`}
                            className="text-xs text-gray-500 dark:text-gray-400 hover:text-[#0999B3] hover:underline truncate block"
                          >
                            Team: {mentor.team.name}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className={`text-xs px-2 sm:px-3 py-1 rounded-full flex-shrink-0 ${
                    mentor.availability.isAvailable
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                  }`}>
                    {mentor.availability.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                {mentor.bio && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                    {mentor.bio}
                  </p>
                )}

                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  {mentor.availability.availableHoursStart && mentor.availability.availableHoursEnd && (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Available Hours:</span>
                      <span>
                        {formatTime(mentor.availability.availableHoursStart)} - {formatTime(mentor.availability.availableHoursEnd)}
                      </span>
                    </div>
                  )}
                  {mentor.availability.timezone && mentor.availability.timezone !== 'UTC' && (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Timezone:</span>
                      <span>{mentor.availability.timezone}</span>
                    </div>
                  )}
                  {mentor.availability.notes && (
                    <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        <span className="font-medium">Note:</span> {mentor.availability.notes}
                      </p>
                    </div>
                  )}
                  {mentor.availability.updatedAt && (
                    <div className="text-xs text-gray-500 dark:text-gray-500 pt-2">
                      Last updated: {new Date(mentor.availability.updatedAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ParticipantDashboard>
  );
}

