import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { judgingAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function Evaluation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isJudge } = useAuth();
  const [evaluation, setEvaluation] = useState(null);
  const [criteria, setCriteria] = useState([]);
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState({});
  const [overallComments, setOverallComments] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isJudge) {
      navigate('/dashboard');
      return;
    }
    loadEvaluationData();
  }, [id, isJudge, navigate]);

  const loadEvaluationData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load evaluation details
      const evalResponse = await judgingAPI.getEvaluationDetails(id);
      const evalData = evalResponse.data;
      setEvaluation(evalData.evaluation);
      setOverallComments(evalData.evaluation.overall_feedback || '');

      // Load existing scores if any
      if (evalData.scores && evalData.scores.length > 0) {
        const scoresObj = {};
        const feedbackObj = {};
        evalData.scores.forEach(score => {
          scoresObj[score.criterion_id] = score.score;
          feedbackObj[score.criterion_id] = score.feedback || '';
        });
        setScores(scoresObj);
        setFeedback(feedbackObj);
      }

      // Load judging criteria for this hackathon
      // Try to get criteria directly from the hackathon if available
      const hackathonId = evalData.evaluation.hackathon_id;
      
      try {
        // First try: Get criteria directly from hackathon (if API allows)
        // This is a fallback - we'll use getMyJudgingCriteria as primary
        const criteriaResponse = await judgingAPI.getMyJudgingCriteria();
        const allCriteria = criteriaResponse.data.criteria || [];
        
        console.log('📋 All criteria loaded:', allCriteria);
        console.log('🔍 Looking for hackathon_id:', hackathonId);
        console.log('🔍 Evaluation data:', evalData.evaluation);
        
        // Find criteria for this hackathon using hackathon_id
        const hackathonCriteria = allCriteria.find(
          c => c.hackathon_id === hackathonId
        );
        
        console.log('✅ Found hackathon criteria:', hackathonCriteria);
        
      if (hackathonCriteria && hackathonCriteria.criteria && hackathonCriteria.criteria.length > 0) {
        setCriteria(hackathonCriteria.criteria);
        console.log('✅ Setting criteria:', hackathonCriteria.criteria);
      } else {
        console.warn('⚠️ Judging criteria not found for this hackathon. Hackathon ID:', hackathonId);
        console.warn('Available hackathons:', allCriteria.map(c => ({ id: c.hackathon_id, name: c.hackathon_name })));
        setCriteria([]);
      }
      } catch (criteriaError) {
        console.error('Error loading criteria:', criteriaError);
        // Fallback: Create default criteria
        setCriteria([{
          id: 'default-1',
          name: 'Overall Score',
          description: 'Rate the overall quality of the project',
          weight: 1.0,
          max_score: 10
        }]);
      }
    } catch (error) {
      console.error('Failed to load evaluation data:', error);
      setError(error.response?.data?.message || 'Failed to load evaluation data');
    } finally {
      setLoading(false);
    }
  };

  const handleScoreChange = (criterionId, value) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 0) {
      setScores(prev => {
        const newScores = { ...prev };
        delete newScores[criterionId];
        return newScores;
      });
    } else {
      setScores(prev => ({
        ...prev,
        [criterionId]: numValue
      }));
    }
  };

  const handleFeedbackChange = (criterionId, value) => {
    setFeedback(prev => ({
      ...prev,
      [criterionId]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!evaluation) return;

    // Validate that all criteria have scores
    if (criteria.length === 0) {
      setError('Cannot submit evaluation: No judging criteria defined. Please contact the organizer.');
      return;
    }

    const missingScores = criteria.filter(c => !scores[c.id]);
    if (missingScores.length > 0) {
      setError(`Please provide scores for all criteria. Missing: ${missingScores.map(c => c.name).join(', ')}`);
      return;
    }

    // Validate score ranges
    const invalidScores = criteria.filter(c => {
      const score = scores[c.id];
      const maxScore = c.max_score || 10;
      return score < 0 || score > maxScore;
    });

    if (invalidScores.length > 0) {
      setError(`Some scores are out of range. Maximum score is ${invalidScores[0].max_score || 10}`);
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      // Format scores for submission
      const scoresArray = criteria.map(criterion => ({
        criterion_id: criterion.id,
        score: scores[criterion.id],
        feedback: feedback[criterion.id] || null
      }));

      await judgingAPI.submitEvaluation({
        evaluation_id: parseInt(id),
        scores: scoresArray,
        comments: overallComments || null
      });

      setSuccess('Evaluation submitted successfully!');
      
      // Reload evaluation data to show updated status
      setTimeout(() => {
        loadEvaluationData();
      }, 1000);

      // Optionally navigate back after a delay
      setTimeout(() => {
        navigate('/judging/my-assignments');
      }, 2000);
    } catch (error) {
      console.error('Failed to submit evaluation:', error);
      setError(error.response?.data?.message || 'Failed to submit evaluation');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isJudge) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!evaluation) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg">
            {error || 'Evaluation not found'}
          </div>
          <Link to="/judging/my-assignments" className="mt-4 inline-block text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A]">
            ← Back to My Assignments
          </Link>
        </div>
      </div>
    );
  }

  const isCompleted = evaluation.status === 'completed';
  const isConflict = evaluation.status === 'conflict';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Link to="/judging/my-assignments" className="text-[#0999B3] hover:text-[#077A8F] font-medium mb-4 inline-block">
            ← Back to My Assignments
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Project Evaluation</h1>
          <p className="text-gray-600 dark:text-gray-400">Evaluate the project based on the judging criteria</p>
        </div>

        {/* Status Badge */}
        <div className="mb-6">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            isCompleted 
              ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]' 
              : isConflict
              ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
              : 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
          }`}>
            Status: {evaluation.status}
          </span>
          {isCompleted && evaluation.overall_score !== null && (
            <span className="ml-3 text-gray-600 dark:text-gray-400">
              Overall Score: <span className="font-semibold">{parseFloat(evaluation.overall_score).toFixed(2)}</span>
            </span>
          )}
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="mb-6 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg">
            {success}
          </div>
        )}

        {/* Project Information */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">{evaluation.title}</h2>
          <div className="space-y-3 mb-4">
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Team:</span>
              <span className="ml-2 text-gray-900 dark:text-white">{evaluation.team_name}</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Hackathon:</span>
              <span className="ml-2 text-gray-900 dark:text-white">{evaluation.hackathon_name}</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Description:</span>
              <p className="mt-1 text-gray-700 dark:text-gray-300">{evaluation.description}</p>
            </div>
            {evaluation.repo_link && (
              <div>
                <a
                  href={evaluation.repo_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A] inline-flex items-center"
                >
                  <span className="mr-1">🔗</span>
                  View Repository
                </a>
              </div>
            )}
            {evaluation.demo_video_link && (
              <div>
                <a
                  href={evaluation.demo_video_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A] inline-flex items-center"
                >
                  <span className="mr-1">🎥</span>
                  View Demo Video
                </a>
              </div>
            )}
            {evaluation.tech_stack && evaluation.tech_stack.length > 0 && (
              <div>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Tech Stack:</span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {evaluation.tech_stack.map((tech, index) => (
                    <span
                      key={index}
                      className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded"
                    >
                      {tech.technology}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Evaluation Form */}
        {!isConflict && (
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">Evaluation Criteria</h2>

            {criteria.length === 0 ? (
              <div className="text-center py-12">
                <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border-2 border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-8 max-w-2xl mx-auto">
                  <div className="mb-4">
                    <span className="text-5xl">⚠️</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0999B3] dark:text-[#0999B3] mb-3">
                    Judging Criteria Required
                  </h3>
                  <p className="text-[#0999B3] dark:text-[#0999B3] mb-4">
                    This hackathon does not have judging criteria set up yet. You cannot evaluate projects until the organizer defines the evaluation criteria.
                  </p>
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-4 text-left">
                    <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mb-2">What you need to do:</p>
                    <ol className="text-sm text-gray-600 dark:text-gray-400 list-decimal list-inside space-y-1">
                      <li>Contact the hackathon organizer</li>
                      <li>Ask them to set up judging criteria in the "Judging Criteria" section</li>
                      <li>Once criteria are set up, you'll be able to evaluate this project</li>
                    </ol>
                  </div>
                  <Link 
                    to="/judging/my-assignments" 
                    className="inline-block bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] font-medium transition-colors"
                  >
                    ← Back to My Assignments
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4 p-4 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg">
                  <p className="text-sm text-[#0999B3] dark:text-[#0999B3]">
                    <strong>📝 Evaluation Form:</strong> Please provide scores for each criterion below. All scores are required.
                  </p>
                </div>
                <div className="space-y-6 mb-6">
                  {criteria.map((criterion) => {
                    const maxScore = criterion.max_score || 10;
                    const currentScore = scores[criterion.id] || '';
                    const currentFeedback = feedback[criterion.id] || '';

                    return (
                      <div key={criterion.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-700">
                        <div className="mb-4">
                          <label className="block text-lg font-semibold text-gray-900 dark:text-white mb-1">
                            {criterion.name}
                            {criterion.weight && (
                              <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                                (Weight: {parseFloat(criterion.weight).toFixed(2)})
                              </span>
                            )}
                          </label>
                          {criterion.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{criterion.description}</p>
                          )}
                        </div>

                        <div className="mb-4">
                          <label htmlFor={`score-${criterion.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Score (0 - {maxScore}) *
                          </label>
                          <input
                            id={`score-${criterion.id}`}
                            type="number"
                            min="0"
                            max={maxScore}
                            step="0.1"
                            value={currentScore}
                            onChange={(e) => handleScoreChange(criterion.id, e.target.value)}
                            disabled={isCompleted}
                            required
                            placeholder={`Enter score (0-${maxScore})`}
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:cursor-not-allowed text-lg dark:bg-gray-800 dark:text-white"
                          />
                        </div>

                        <div>
                          <label htmlFor={`feedback-${criterion.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Feedback (Optional)
                          </label>
                          <textarea
                            id={`feedback-${criterion.id}`}
                            value={currentFeedback}
                            onChange={(e) => handleFeedbackChange(criterion.id, e.target.value)}
                            disabled={isCompleted}
                            rows={3}
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:cursor-not-allowed dark:bg-gray-800 dark:text-white"
                            placeholder="Provide specific feedback for this criterion..."
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Overall Comments */}
                <div className="mb-6 border-t border-gray-200 dark:border-gray-700 pt-6">
                  <label htmlFor="overall-comments" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Overall Comments (Optional)
                  </label>
                  <textarea
                    id="overall-comments"
                    value={overallComments}
                    onChange={(e) => setOverallComments(e.target.value)}
                    disabled={isCompleted}
                    rows={4}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:cursor-not-allowed dark:bg-gray-800 dark:text-white"
                    placeholder="Provide overall feedback about the project..."
                  />
                </div>

                {/* Submit Button */}
                {!isCompleted && (
                  <div className="flex justify-end border-t border-gray-200 pt-6">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="bg-[#0999B3] text-white px-8 py-3 rounded-lg hover:bg-[#077A8F] disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors text-lg shadow-md hover:shadow-lg"
                    >
                      {submitting ? 'Submitting...' : 'Submit Evaluation'}
                    </button>
                  </div>
                )}

                {isCompleted && (
                  <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border-2 border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg">
                    <p className="font-semibold">✓ This evaluation has been completed.</p>
                    <p className="text-sm mt-1">You can review your scores above.</p>
                  </div>
                )}
              </>
            )}
          </form>
        )}


        {isConflict && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg">
              <h3 className="font-semibold mb-2">Conflict of Interest Declared</h3>
              <p>{evaluation.overall_feedback || 'A conflict of interest has been declared for this project.'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

