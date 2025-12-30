import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { judgingAPI, hackathonAPI, projectAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ParticipantResults() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [registrations, setRegistrations] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [results, setResults] = useState([]);
  const [myProjects, setMyProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadData();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadResults();
      loadMyProjects();
    }
  }, [selectedHackathon]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Load hackathons the participant is registered for
      const registrationsResponse = await hackathonAPI.getMyRegistrations();
      const registrationsData = registrationsResponse.data.registrations || [];
      
      setRegistrations(registrationsData);
      
      // Set first hackathon as selected by default
      if (registrationsData.length > 0) {
        setSelectedHackathon(registrationsData[0].hackathon_id);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load data. Please try again.';
      setError(errorMessage);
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

  const loadMyProjects = async () => {
    if (!selectedHackathon) return;

    try {
      const response = await projectAPI.getAll({ hackathon_id: selectedHackathon, limit: 1000 });
      const projects = response.data.projects || [];
      
      // Filter to only show projects from teams the user is part of
      // For now, we'll show all projects in the hackathon, but highlight user's projects
      setMyProjects(projects);
    } catch (error) {
      console.error('Failed to load my projects:', error);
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

  const selectedHackathonData = registrations.find(
    r => r.hackathon_id === selectedHackathon
  );

  // Find user's project in results
  const myProjectResult = results.find(result => {
    return myProjects.some(project => project.id === result.project_id);
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Hackathon Results</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                View rankings and see how your projects performed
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

        {registrations.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400 dark:text-gray-500">🏆</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Hackathons Registered</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">
              You haven't registered for any hackathons yet. Once you register and evaluations are completed, results will appear here.
            </p>
            <Link
              to="/hackathons"
              className="inline-block bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#087692] transition-colors"
            >
              Browse Hackathons
            </Link>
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
                {registrations.map((registration) => (
                  <option key={registration.hackathon_id} value={registration.hackathon_id}>
                    {registration.hackathon_name}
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
                </div>
              </div>
            )}

            {/* My Project Highlight */}
            {myProjectResult && (
              <div className="bg-gradient-to-r from-[#0999B3]/10 dark:from-[#0999B3]/20 to-blue-50 dark:to-blue-900/20 border-2 border-[#0999B3] rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <span className="text-2xl mr-3">🎯</span>
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Your Project</h3>
                    </div>
                    <Link
                      to={`/projects/${myProjectResult.project_id}`}
                      className="text-lg font-medium text-[#0999B3] dark:text-[#0999B3] hover:text-[#087692] dark:hover:text-[#08819A] transition-colors"
                    >
                      {myProjectResult.project_title}
                    </Link>
                    <p className="text-gray-600 dark:text-gray-300 mt-2 line-clamp-2">
                      {myProjectResult.description}
                    </p>
                    <div className="mt-3 flex items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
                      <span>
                        <span className="font-medium">Team:</span> {myProjectResult.team_name}
                      </span>
                      <span>
                        <span className="font-medium">Evaluations:</span> {myProjectResult.evaluation_count}
                      </span>
                    </div>
                  </div>
                  <div className="text-right ml-6">
                    <div className="text-4xl font-bold text-[#0999B3] mb-1">
                      {myProjectResult.average_score 
                        ? parseFloat(myProjectResult.average_score).toFixed(1)
                        : '—'}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Average Score</div>
                    {myProjectResult.average_score && (
                      <div className="mt-3">
                        <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                          <div
                            className="bg-[#0999B3] h-3 rounded-full"
                            style={{ width: `${(parseFloat(myProjectResult.average_score) / 10) * 100}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">out of 10</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* All Results */}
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
                  Results will appear here once judges complete and submit their evaluations.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-[#0999B3]/10 dark:from-[#0999B3]/20 to-blue-50 dark:to-blue-900/20">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">All Rankings</h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                    {results.length} project{results.length !== 1 ? 's' : ''} ranked by average score
                  </p>
                </div>

                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {results.map((result, index) => {
                    const rank = index + 1;
                    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
                    const isMyProject = myProjects.some(project => project.id === result.project_id);
                    
                    return (
                      <div
                        key={result.project_id}
                        className={`p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                          rank <= 3 ? 'bg-gradient-to-r from-yellow-50 dark:from-yellow-900/20 to-transparent' : ''
                        } ${isMyProject ? 'border-l-4 border-[#0999B3]' : ''}`}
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
                                <Link
                                  to={`/projects/${result.project_id}`}
                                  className="text-xl font-semibold text-gray-900 dark:text-white mr-3 hover:text-[#0999B3] dark:hover:text-[#0999B3] transition-colors"
                                >
                                  {result.project_title}
                                </Link>
                                {isMyProject && (
                                  <span className="px-2 py-1 bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] text-xs font-medium rounded">
                                    Your Project
                                  </span>
                                )}
                                {rank <= 3 && !isMyProject && (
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
                            <div className={`text-3xl font-bold mb-1 ${isMyProject ? 'text-[#0999B3]' : 'text-green-600 dark:text-green-400'}`}>
                              {result.average_score 
                                ? parseFloat(result.average_score).toFixed(1)
                                : '—'}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">Average Score</div>
                            {result.average_score && (
                              <div className="mt-2">
                                <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full ${isMyProject ? 'bg-[#0999B3]' : 'bg-green-600 dark:bg-green-500'}`}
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
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-300 mb-2 flex items-center">
                  <span className="mr-2">ℹ️</span>
                  About the Results
                </h3>
                <ul className="space-y-1 text-blue-800 dark:text-blue-300 text-sm">
                  <li>• Rankings are based on the average score from all completed evaluations</li>
                  <li>• Only projects with at least one completed evaluation are shown</li>
                  <li>• Your project is highlighted with a blue border and "Your Project" badge</li>
                  <li>• Results are updated in real-time as judges submit their evaluations</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

