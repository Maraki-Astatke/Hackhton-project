import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { judgingAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ViewResults() {
  const { isJudge } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isJudge) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isJudge, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadResults();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await judgingAPI.getMyHackathons();
      const hackathonsData = response.data.hackathons || [];
      
      setHackathons(hackathonsData);
      
      // Set first hackathon as selected by default
      if (hackathonsData.length > 0) {
        setSelectedHackathon(hackathonsData[0].hackathon_id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load hackathons. Please try again.';
      setError(errorMessage);
      console.error('Full error details:', error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const loadResults = async () => {
    if (!selectedHackathon) return;

    try {
      setResultsLoading(true);
      setError('');
      const response = await judgingAPI.getHackathonResults({
        hackathon_id: selectedHackathon
      });
      
      setResults(response.data.results || []);
    } catch (error) {
      console.error('Failed to load results:', error);
      setError(error.response?.data?.message || 'Failed to load results. Please try again.');
    } finally {
      setResultsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        </div>
      </div>
    );
  }

  const selectedHackathonData = hackathons.find(
    h => h.hackathon_id === selectedHackathon
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Hackathon Results</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                View final rankings and scores for hackathons you're judging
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
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {hackathons.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400 dark:text-gray-500">🏆</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Hackathons Assigned</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm">
              You haven't been assigned to any hackathons yet. Once assigned and evaluations are complete, results will appear here.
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
                className="w-full md:w-auto px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
              >
                {hackathons.map((hackathon) => (
                  <option key={hackathon.hackathon_id} value={hackathon.hackathon_id}>
                    {hackathon.hackathon_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Hackathon Info */}
            {selectedHackathonData && (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  {selectedHackathonData.hackathon_name}
                </h2>
                {selectedHackathonData.description && (
                  <p className="text-gray-600 dark:text-gray-300">{selectedHackathonData.description}</p>
                )}
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                  {selectedHackathonData.start_date && (
                    <span>
                      Start: {new Date(selectedHackathonData.start_date).toLocaleDateString()}
                    </span>
                  )}
                  {selectedHackathonData.end_date && (
                    <span>
                      End: {new Date(selectedHackathonData.end_date).toLocaleDateString()}
                    </span>
                  )}
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    selectedHackathonData.status === 'completed' 
                      ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
                      : selectedHackathonData.status === 'ongoing'
                      ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                  }`}>
                    {selectedHackathonData.status}
                  </span>
                </div>
              </div>
            )}

            {/* Results */}
            {resultsLoading ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                </div>
              </div>
            ) : results.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400 dark:text-gray-500">📊</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Results Yet</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm">
                  Results will appear here once evaluations are completed and submitted.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-[#0999B3]/10 to-[#0999B3]/10 dark:from-[#0999B3]/20 dark:to-[#0999B3]/20">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Final Rankings</h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                    {results.length} project{results.length !== 1 ? 's' : ''} ranked by average score
                  </p>
                </div>

                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {results.map((result, index) => {
                    const rank = index + 1;
                    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
                    
                    return (
                      <div
                        key={result.project_id}
                        className={`p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                          rank <= 3 ? 'bg-gradient-to-r from-yellow-50 to-transparent dark:from-yellow-900/20 dark:to-transparent' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start flex-1">
                            {/* Rank */}
                            <div className="flex-shrink-0 w-12 text-center mr-4">
                              {medal ? (
                                <div className="text-3xl">{medal}</div>
                              ) : (
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                                  rank <= 3
                                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                                }`}>
                                  {rank}
                                </div>
                              )}
                            </div>

                            {/* Project Info */}
                            <div className="flex-1">
                              <div className="flex items-center mb-2">
                                <h4 className="text-xl font-semibold text-gray-900 dark:text-white mr-3">
                                  {result.project_title}
                                </h4>
                                {rank <= 3 && (
                                  <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-xs font-medium rounded">
                                    Top {rank}
                                  </span>
                                )}
                              </div>
                              
                              <p className="text-gray-600 dark:text-gray-300 mb-3 line-clamp-2">
                                {result.description}
                              </p>

                              <div className="flex flex-wrap items-center gap-4 text-sm">
                                <div>
                                  <span className="text-gray-500 dark:text-gray-400">Team:</span>
                                  <span className="ml-1 font-medium text-gray-900 dark:text-white">
                                    {result.team_name}
                                  </span>
                                </div>
                                
                                {result.tech_stack && result.tech_stack.length > 0 && (
                                  <div className="flex items-center flex-wrap gap-2">
                                    <span className="text-gray-500 dark:text-gray-400">Tech:</span>
                                    {result.tech_stack.slice(0, 3).map((tech, idx) => (
                                      <span
                                        key={idx}
                                        className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded"
                                      >
                                        {tech.technology}
                                      </span>
                                    ))}
                                    {result.tech_stack.length > 3 && (
                                      <span className="text-xs text-gray-500 dark:text-gray-400">
                                        +{result.tech_stack.length - 3} more
                                      </span>
                                    )}
                                  </div>
                                )}

                                <div>
                                  <span className="text-gray-500 dark:text-gray-400">Evaluations:</span>
                                  <span className="ml-1 font-medium text-gray-900 dark:text-white">
                                    {result.evaluation_count}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Score */}
                          <div className="flex-shrink-0 ml-6 text-right">
                            <div className="text-3xl font-bold text-[#0999B3] dark:text-[#0999B3] mb-1">
                              {result.average_score 
                                ? parseFloat(result.average_score).toFixed(1)
                                : '—'}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">Average Score</div>
                            {result.average_score && (
                              <div className="mt-2">
                                <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                  <div
                                    className="bg-[#0999B3] dark:bg-[#0999B3] h-2 rounded-full"
                                    style={{ width: `${(parseFloat(result.average_score) / 10) * 100}%` }}
                                  ></div>
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">out of 10</div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Info Box */}
            {results.length > 0 && (
              <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-[#0999B3] dark:text-[#0999B3] mb-2 flex items-center">
                  <span className="mr-2">ℹ️</span>
                  About the Results
                </h3>
                <ul className="space-y-1 text-[#0999B3] dark:text-[#0999B3] text-sm">
                  <li>• Rankings are based on the average score from all completed evaluations</li>
                  <li>• Only projects with at least one completed evaluation are shown</li>
                  <li>• Scores are calculated using weighted criteria from the judging guidelines</li>
                  <li>• Results are updated in real-time as evaluations are submitted</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

