import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { judgingAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function OrganizerConflicts() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conflictsLoading, setConflictsLoading] = useState(false);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState({});

  useEffect(() => {
    if (!isOrganizer) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isOrganizer, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadConflicts();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await hackathonAPI.getMyHackathons();
      const hackathonsData = response.data.hackathons || [];
      
      setHackathons(hackathonsData);
      
      // Set first hackathon as selected by default
      if (hackathonsData.length > 0) {
        setSelectedHackathon(hackathonsData[0].id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load hackathons. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const loadConflicts = async () => {
    if (!selectedHackathon) return;

    try {
      setConflictsLoading(true);
      setError('');
      const response = await judgingAPI.getConflicts({
        hackathon_id: selectedHackathon
      });
      
      setConflicts(response.data.conflicts || []);
    } catch (error) {
      console.error('Failed to load conflicts:', error);
      setError(error.response?.data?.message || 'Failed to load conflicts. Please try again.');
    } finally {
      setConflictsLoading(false);
    }
  };

  const handleRemoveAssignment = async (evaluationId) => {
    if (!window.confirm('Are you sure you want to remove this conflict assignment? The project can then be reassigned to another judge.')) {
      return;
    }

    try {
      setRemoving(prev => ({ ...prev, [evaluationId]: true }));
      setError('');
      
      await judgingAPI.removeConflictAssignment(evaluationId);
      
      // Reload conflicts
      await loadConflicts();
      
      // Show success message
      alert('Conflict resolved successfully. The conflict history has been preserved. You can now reassign this project to another judge.');
    } catch (error) {
      console.error('Failed to remove conflict assignment:', error);
      setError(error.response?.data?.message || 'Failed to remove conflict assignment. Please try again.');
    } finally {
      setRemoving(prev => ({ ...prev, [evaluationId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        </div>
      </div>
    );
  }

  const selectedHackathonData = hackathons.find(
    h => h.id === selectedHackathon
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Declared Conflicts</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                View and manage conflicts of interest declared by judges
              </p>
            </div>
            <Link
              to="/dashboard"
              className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {hackathons.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400">🏆</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Hackathons Created</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm">
              You haven't created any hackathons yet. Conflicts will appear here once judges declare them.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hackathon Selector */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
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

            {/* Hackathon Info */}
            {selectedHackathonData && (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  {selectedHackathonData.name}
                </h2>
                {selectedHackathonData.description && (
                  <p className="text-gray-600 dark:text-gray-400">{selectedHackathonData.description}</p>
                )}
              </div>
            )}

            {/* Conflicts List */}
            {conflictsLoading ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                </div>
              </div>
            ) : conflicts.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400">✅</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Conflicts Declared</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm">
                  No judges have declared conflicts of interest for this hackathon yet.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-red-50 dark:from-red-900/20 to-orange-50 dark:to-orange-900/20">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Declared Conflicts</h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                    {conflicts.length} conflict{conflicts.length !== 1 ? 's' : ''} declared
                  </p>
                </div>

                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {conflicts.map((conflict) => {
                    const isResolved = conflict.resolved_at !== null;
                    return (
                      <div
                        key={conflict.evaluation_id}
                        className={`p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                          isResolved ? 'bg-gray-50 dark:bg-gray-800/50 opacity-90' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            {/* Project Info */}
                            <div className="mb-4">
                              <div className="flex items-center mb-2">
                                <Link
                                  to={`/projects/${conflict.project_id}`}
                                  className="text-xl font-semibold text-gray-900 dark:text-white hover:text-[#0999B3] dark:hover:text-[#0AB3D0] transition-colors"
                                >
                                  {conflict.project_title}
                                </Link>
                                {isResolved ? (
                                  <span className="ml-3 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium rounded">
                                    Resolved
                                  </span>
                                ) : (
                                  <span className="ml-3 px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs font-medium rounded">
                                    Conflict
                                  </span>
                                )}
                              </div>
                            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2 line-clamp-2">
                              {conflict.project_description}
                            </p>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                              <span>
                                <span className="font-medium">Team:</span> {conflict.team_name}
                              </span>
                            </div>
                          </div>

                          {/* Judge Info */}
                          <div className={`mb-4 p-4 rounded-lg ${
                            isResolved 
                              ? 'bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600' 
                              : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
                          }`}>
                            <div className="flex items-center mb-2">
                              <span className="text-lg mr-2">👤</span>
                              <span className="font-semibold text-gray-900 dark:text-white">Judge:</span>
                              <span className="ml-2 text-gray-700 dark:text-gray-300">{conflict.judge_username}</span>
                              <span className="ml-2 text-gray-500 dark:text-gray-400 text-sm">({conflict.judge_email})</span>
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400 mt-1 space-y-1">
                              {conflict.conflict_declared_at && (
                                <div>
                                  Declared on: {new Date(conflict.conflict_declared_at).toLocaleString()}
                                </div>
                              )}
                              {isResolved && conflict.resolved_at && (
                                <div className="text-green-700 dark:text-green-400 font-medium">
                                  ✓ Resolved on: {new Date(conflict.resolved_at).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Conflict Reason */}
                          <div className={`p-4 rounded-lg ${
                            isResolved 
                              ? 'bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600' 
                              : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                          }`}>
                            <div className="flex items-start">
                              <span className="text-lg mr-2">⚠️</span>
                              <div className="flex-1">
                                <h4 className={`font-semibold mb-2 ${
                                  isResolved ? 'text-gray-700 dark:text-gray-300' : 'text-red-900 dark:text-red-300'
                                }`}>
                                  Reason for Conflict
                                </h4>
                                <p className={`text-sm whitespace-pre-wrap ${
                                  isResolved ? 'text-gray-600 dark:text-gray-400' : 'text-red-800 dark:text-red-300'
                                }`}>
                                  {conflict.conflict_reason}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="ml-6 flex flex-col gap-2">
                          {isResolved ? (
                            <>
                              <button
                                disabled
                                className="px-4 py-2 rounded-lg font-medium bg-green-100 text-green-800 cursor-not-allowed whitespace-nowrap"
                              >
                                ✓ Already Resolved
                              </button>
                              <Link
                                to={`/judges/assign-projects`}
                                className="px-4 py-2 rounded-lg font-medium text-center bg-[#0999B3] text-white hover:bg-[#087692] transition-colors whitespace-nowrap"
                              >
                                Reassign Project
                              </Link>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleRemoveAssignment(conflict.evaluation_id)}
                                disabled={removing[conflict.evaluation_id]}
                                className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                                  removing[conflict.evaluation_id]
                                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    : 'bg-[#0999B3] text-white hover:bg-[#087692]'
                                }`}
                              >
                                {removing[conflict.evaluation_id] ? 'Resolving...' : 'Resolve Conflict'}
                              </button>
                              <Link
                                to={`/judges/assign-projects`}
                                className="px-4 py-2 rounded-lg font-medium text-center bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors whitespace-nowrap"
                              >
                                Reassign Project
                              </Link>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

