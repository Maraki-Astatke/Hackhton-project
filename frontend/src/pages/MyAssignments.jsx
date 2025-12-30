import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { judgingAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function MyAssignments() {
  const { isJudge } = useAuth();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, assigned, completed, conflict

  useEffect(() => {
    if (!isJudge) {
      navigate('/dashboard');
      return;
    }
    loadAssignments();
  }, [isJudge, navigate]);

  const loadAssignments = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await judgingAPI.getMyAssignments();
      const assignmentsData = response.data.assignments || [];
      
      // Process assignments - ensure tech_stack is properly formatted
      const processedAssignments = assignmentsData.map(assignment => ({
        ...assignment,
        tech_stack: Array.isArray(assignment.tech_stack) 
          ? assignment.tech_stack 
          : assignment.tech_stack || []
      }));
      
      setAssignments(processedAssignments);
    } catch (error) {
      console.error('Failed to load assignments:', error);
      setError('Failed to load assignments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredAssignments = assignments.filter(assignment => {
    if (filter === 'all') return true;
    return assignment.evaluation_status === filter;
  });

  const stats = {
    total: assignments.length,
    assigned: assignments.filter(a => a.evaluation_status === 'assigned').length,
    completed: assignments.filter(a => a.evaluation_status === 'completed').length,
    conflict: assignments.filter(a => a.evaluation_status === 'conflict').length
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-600 border-t-transparent"></div>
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Assignments</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                View and manage all your assigned project evaluations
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

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-[#0999B3]/20 dark:bg-[#0999B3]/20 rounded-lg flex items-center justify-center mr-3">
                <span className="text-[#0999B3] dark:text-[#0999B3] text-lg">📋</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center mr-3">
                <span className="text-yellow-600 dark:text-yellow-400 text-lg">⏳</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Pending</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.assigned}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-[#0999B3]/20 dark:bg-[#0999B3]/20 rounded-lg flex items-center justify-center mr-3">
                <span className="text-[#0999B3] dark:text-[#0999B3] text-lg">✅</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completed}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-[#0999B3]/20 dark:bg-[#0999B3]/20 rounded-lg flex items-center justify-center mr-3">
                <span className="text-[#0999B3] dark:text-[#0999B3] text-lg">🚫</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Conflicts</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.conflict}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <div className="flex space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-[#0999B3] text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              All ({stats.total})
            </button>
            <button
              onClick={() => setFilter('assigned')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'assigned'
                  ? 'bg-[#0999B3] text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Pending ({stats.assigned})
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'completed'
                  ? 'bg-[#0999B3] text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Completed ({stats.completed})
            </button>
            {stats.conflict > 0 && (
              <button
                onClick={() => setFilter('conflict')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'conflict'
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Conflicts ({stats.conflict})
              </button>
            )}
          </div>
        </div>

        {/* Assignments List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          {filteredAssignments.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl text-gray-400 dark:text-gray-500">⚖️</span>
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-lg font-medium">
                {filter === 'all' 
                  ? 'No assignments yet'
                  : `No ${filter} assignments`
                }
              </p>
              <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
                {filter === 'all'
                  ? "You'll be assigned projects when hackathons begin"
                  : 'Try selecting a different filter'
                }
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredAssignments.map((assignment) => (
                <div
                  key={assignment.evaluation_id}
                  className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                          {assignment.project_title}
                        </h3>
                        <span
                          className={`text-xs px-3 py-1 rounded-full font-medium ${
                            assignment.evaluation_status === 'completed'
                              ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
                              : assignment.evaluation_status === 'assigned'
                              ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
                              : assignment.evaluation_status === 'conflict'
                              ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3]'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {assignment.evaluation_status}
                        </span>
                      </div>

                      <p className="text-gray-600 dark:text-gray-300 mb-4 line-clamp-2">
                        {assignment.project_description}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">Team</p>
                          <p className="text-gray-900 dark:text-white font-medium">{assignment.team_name}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">Hackathon</p>
                          <p className="text-gray-900 dark:text-white font-medium">{assignment.hackathon_name}</p>
                        </div>
                        {assignment.average_score !== null && (
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Average Score</p>
                            <p className="text-gray-900 dark:text-white font-medium">
                              {parseFloat(assignment.average_score).toFixed(1)} / 10
                            </p>
                          </div>
                        )}
                        {assignment.scores_submitted > 0 && (
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Scores Submitted</p>
                            <p className="text-gray-900 dark:text-white font-medium">
                              {assignment.scores_submitted} criteria
                            </p>
                          </div>
                        )}
                      </div>

                      {assignment.tech_stack && assignment.tech_stack.length > 0 && (
                        <div className="mb-4">
                          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Tech Stack</p>
                          <div className="flex flex-wrap gap-2">
                            {assignment.tech_stack.slice(0, 5).map((tech, index) => (
                              <span
                                key={index}
                                className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded"
                              >
                                {tech.technology}
                              </span>
                            ))}
                            {assignment.tech_stack.length > 5 && (
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                +{assignment.tech_stack.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {assignment.project_repo && (
                        <div className="mb-2">
                          <a
                            href={assignment.project_repo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A] inline-flex items-center"
                          >
                            <span className="mr-1">🔗</span>
                            View Repository
                          </a>
                        </div>
                      )}

                      {assignment.project_demo && (
                        <div>
                          <a
                            href={assignment.project_demo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A] inline-flex items-center"
                          >
                            <span className="mr-1">🎥</span>
                            View Demo
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="ml-6 flex flex-col items-end">
                      <Link
                        to={`/judging/evaluations/${assignment.evaluation_id}`}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                          assignment.evaluation_status === 'completed'
                            ? 'bg-[#0999B3] text-white hover:bg-[#077A8F]'
                            : assignment.evaluation_status === 'conflict'
                            ? 'bg-gray-600 text-white hover:bg-gray-700'
                            : 'bg-[#0999B3] text-white hover:bg-[#077A8F]'
                        }`}
                      >
                        {assignment.evaluation_status === 'completed'
                          ? 'Review'
                          : assignment.evaluation_status === 'conflict'
                          ? 'View Details'
                          : 'Evaluate'}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

