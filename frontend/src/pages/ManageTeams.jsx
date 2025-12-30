import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { teamAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ManageTeams() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOrganizer) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isOrganizer, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadTeams();
    } else {
      loadAllTeams();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getMyHackathons();
      const hackathonsData = response.data.hackathons || [];
      setHackathons(hackathonsData);
      if (hackathonsData.length > 0 && !selectedHackathon) {
        // Optionally auto-select first hackathon
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setError('Failed to load hackathons');
    }
  };

  const loadAllTeams = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await teamAPI.getOrganizerTeams();
      setTeams(response.data.teams || []);
    } catch (error) {
      console.error('Failed to load teams:', error);
      setError('Failed to load teams');
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    if (!selectedHackathon) return;
    setLoading(true);
    setError('');
    try {
      const response = await teamAPI.getOrganizerTeams({ hackathon_id: selectedHackathon });
      setTeams(response.data.teams || []);
    } catch (error) {
      console.error('Failed to load teams:', error);
      setError('Failed to load teams');
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  // Group teams by hackathon
  const teamsByHackathon = teams.reduce((acc, team) => {
    const hackathonId = team.hackathon_id;
    if (!acc[hackathonId]) {
      acc[hackathonId] = {
        hackathon_name: team.hackathon_name,
        teams: []
      };
    }
    acc[hackathonId].teams.push(team);
    return acc;
  }, {});

  if (!isOrganizer) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to="/dashboard" className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] font-medium">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Manage Teams</h1>
          <p className="text-gray-600 dark:text-gray-400">View and manage teams across your hackathons</p>
        </div>

        {/* Hackathon Filter */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <label htmlFor="hackathon" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Filter by Hackathon
          </label>
          <select
            id="hackathon"
            value={selectedHackathon || ''}
            onChange={(e) => setSelectedHackathon(e.target.value ? parseInt(e.target.value) : null)}
            className="w-full md:w-1/2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
          >
            <option value="">All Hackathons</option>
            {hackathons.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.status})
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : teams.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
            <div className="text-6xl mb-4">👥</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Teams Found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {selectedHackathon
                ? 'No teams have been created for this hackathon yet.'
                : 'No teams have been created for your hackathons yet.'}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(teamsByHackathon).map(([hackathonId, data]) => (
              <div key={hackathonId} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
                  {data.hackathon_name}
                  <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                    ({data.teams.length} {data.teams.length === 1 ? 'team' : 'teams'})
                  </span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {data.teams.map((team) => (
                    <div
                      key={team.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] dark:hover:border-[#0999B3] transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-1">{team.name}</h3>
                          {team.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                              {team.description}
                            </p>
                          )}
                        </div>
                        <span
                          className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            team.is_open
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                          }`}
                        >
                          {team.is_open ? 'Open' : 'Closed'}
                        </span>
                      </div>

                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                        <div className="flex items-center justify-between">
                          <span>👤 Members</span>
                          <span className="font-medium">
                            {team.member_count}/{team.max_size}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>💻 Projects</span>
                          <span className="font-medium">{team.project_count || 0}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>🚀 Created by</span>
                          <span className="font-medium">{team.created_by_username}</span>
                        </div>
                      </div>

                      <Link
                        to={`/teams/${team.id}`}
                        className="block w-full bg-[#0999B3] text-white text-center py-2 px-4 rounded hover:bg-[#08819A] transition-colors text-sm font-medium"
                      >
                        View Team Details
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}













