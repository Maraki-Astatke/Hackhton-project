import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { judgingAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function JudgingGuidelines() {
  const { isJudge } = useAuth();
  const navigate = useNavigate();
  const [criteriaData, setCriteriaData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedHackathon, setSelectedHackathon] = useState(null);

  useEffect(() => {
    if (!isJudge) {
      navigate('/dashboard');
      return;
    }
    loadCriteria();
  }, [isJudge, navigate]);

  const loadCriteria = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await judgingAPI.getMyJudgingCriteria();
      const criteria = response.data.criteria || [];
      
      setCriteriaData(criteria);
      
      // Set first hackathon as selected by default
      if (criteria.length > 0) {
        setSelectedHackathon(criteria[0].hackathon_id);
      }
    } catch (error) {
      console.error('Failed to load judging criteria:', error);
      setError('Failed to load judging criteria. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectedHackathonData = criteriaData.find(
    h => h.hackathon_id === selectedHackathon
  );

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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Judging Guidelines</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Review the evaluation criteria and scoring guidelines for your assigned hackathons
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

        {criteriaData.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400 dark:text-gray-500">📖</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Hackathons Assigned</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm">
              You haven't been assigned to any hackathons yet. Once assigned, the judging criteria will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Hackathon Selector Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sticky top-4">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Hackathons</h3>
                <div className="space-y-2">
                  {criteriaData.map((hackathon) => (
                    <button
                      key={hackathon.hackathon_id}
                      onClick={() => setSelectedHackathon(hackathon.hackathon_id)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        selectedHackathon === hackathon.hackathon_id
                          ? 'bg-[#0999B3] text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      <div className="font-medium">{hackathon.hackathon_name}</div>
                      <div className={`text-xs mt-1 ${
                        selectedHackathon === hackathon.hackathon_id
                          ? 'text-white'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}>
                        {hackathon.criteria.length} criteria
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Criteria Content */}
            <div className="lg:col-span-3">
              {selectedHackathonData ? (
                <div className="space-y-6">
                  {/* Hackathon Info */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                      {selectedHackathonData.hackathon_name}
                    </h2>
                    {selectedHackathonData.hackathon_description && (
                      <p className="text-gray-600 dark:text-gray-300">
                        {selectedHackathonData.hackathon_description}
                      </p>
                    )}
                  </div>

                  {/* General Guidelines */}
                  <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-[#0999B3] dark:text-[#0999B3] mb-3 flex items-center">
                      <span className="mr-2">📋</span>
                      General Guidelines
                    </h3>
                    <ul className="space-y-2 text-[#0999B3] dark:text-[#0999B3]">
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Evaluate each project based on the criteria below</span>
                      </li>
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Provide constructive feedback for each criterion</span>
                      </li>
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Scores are weighted based on criterion importance</span>
                      </li>
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Be fair, objective, and consistent in your evaluations</span>
                      </li>
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>If you have a conflict of interest, declare it immediately</span>
                      </li>
                    </ul>
                  </div>

                  {/* Criteria List */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                        Evaluation Criteria
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                        {selectedHackathonData.criteria.length} criteria to evaluate
                      </p>
                    </div>

                    {selectedHackathonData.criteria.length === 0 ? (
                      <div className="p-12 text-center">
                        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                          <span className="text-2xl text-gray-400 dark:text-gray-500">📝</span>
                        </div>
                        <p className="text-gray-500 dark:text-gray-400">No criteria defined for this hackathon yet.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {selectedHackathonData.criteria.map((criterion, index) => (
                          <div key={criterion.id} className="p-6">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center mb-2">
                                  <span className="w-8 h-8 bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full flex items-center justify-center font-semibold mr-3">
                                    {index + 1}
                                  </span>
                                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    {criterion.name}
                                  </h4>
                                </div>
                                {criterion.description && (
                                  <p className="text-gray-600 dark:text-gray-300 ml-11 mb-3">
                                    {criterion.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="ml-11 grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Weight</p>
                                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                                  {(parseFloat(criterion.weight) * 100).toFixed(0)}%
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  {criterion.weight}x multiplier
                                </p>
                              </div>
                              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Max Score</p>
                                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                                  {criterion.max_score || 'N/A'}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">points</p>
                              </div>
                              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Weighted Max</p>
                                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                                  {criterion.max_score && criterion.weight
                                    ? ((parseFloat(criterion.max_score) * parseFloat(criterion.weight)).toFixed(1))
                                    : 'N/A'}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">weighted points</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Scoring Information */}
                  <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-[#0999B3] dark:text-[#0999B3] mb-3 flex items-center">
                      <span className="mr-2">⭐</span>
                      Scoring System
                    </h3>
                    <div className="space-y-2 text-[#0999B3] dark:text-[#0999B3]">
                      <p>
                        <strong>Weighted Scoring:</strong> Each criterion has a weight that determines its importance in the final score.
                      </p>
                      <p>
                        <strong>Final Score Calculation:</strong> The overall score is calculated as a weighted average of all criterion scores.
                      </p>
                      <p>
                        <strong>Formula:</strong> Overall Score = Σ(Score × Weight) / Σ(Weight)
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                  <p className="text-gray-500 dark:text-gray-400">Select a hackathon to view criteria</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

