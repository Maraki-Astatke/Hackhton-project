import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { judgingAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function DeclareConflicts() {
  const { isJudge } = useAuth();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [conflictReason, setConflictReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isJudge) {
      navigate('/dashboard');
      return;
    }
    loadAssignments();
  }, [isJudge, navigate]);

  // Clear success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const loadAssignments = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await judgingAPI.getMyAssignments();
      const assignmentsData = response.data.assignments || [];
      
      // Filter to show only assigned (not completed or already conflicted)
      const activeAssignments = assignmentsData.filter(
        a => a.evaluation_status === 'assigned'
      );
      
      setAssignments(activeAssignments);
    } catch (error) {
      console.error('Failed to load assignments:', error);
      setError('Failed to load assignments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeclareConflict = async () => {
    if (!selectedAssignment) {
      setError('Please select an assignment');
      return;
    }

    if (!conflictReason.trim()) {
      setError('Please provide a reason for the conflict');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      await judgingAPI.declareConflict({
        evaluation_id: selectedAssignment.evaluation_id,
        reason: conflictReason.trim()
      });

      setSuccess('Conflict of interest declared successfully');
      setSelectedAssignment(null);
      setConflictReason('');
      
      // Reload assignments
      await loadAssignments();
    } catch (error) {
      console.error('Failed to declare conflict:', error);
      setError(error.response?.data?.message || 'Failed to declare conflict. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-red-600 border-t-transparent"></div>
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Declare Conflicts of Interest</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                If you have a conflict of interest with any assigned project, please declare it here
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

        {/* Info Box */}
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-300 mb-2 flex items-center">
            <span className="mr-2">⚠️</span>
            Important Information
          </h3>
          <ul className="space-y-1 text-yellow-800 dark:text-yellow-300 text-sm">
            <li>• A conflict of interest may include: personal relationships, financial interests, or other circumstances that could affect your judgment</li>
            <li>• Once declared, you will not be able to evaluate this project</li>
            <li>• Please be honest and thorough when explaining the conflict</li>
            <li>• Contact the organizer if you have questions about what constitutes a conflict</li>
          </ul>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 px-4 py-3 rounded-lg mb-6">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assignments List */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Active Assignments</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                Select an assignment to declare a conflict
              </p>
            </div>

            {assignments.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400 dark:text-gray-500">✅</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Active Assignments</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm">
                  All your assignments have been completed or conflicts have already been declared.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-96 overflow-y-auto">
                {assignments.map((assignment) => (
                  <button
                    key={assignment.evaluation_id}
                    onClick={() => {
                      setSelectedAssignment(assignment);
                      setError('');
                    }}
                    className={`w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                      selectedAssignment?.evaluation_id === assignment.evaluation_id
                        ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-600 dark:border-blue-500'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-1">
                          {assignment.project_title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-2">
                          {assignment.project_description}
                        </p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                          <span>Team: {assignment.team_name}</span>
                          <span>•</span>
                          <span>{assignment.hackathon_name}</span>
                        </div>
                      </div>
                      {selectedAssignment?.evaluation_id === assignment.evaluation_id && (
                        <span className="ml-2 text-blue-600 dark:text-blue-400">✓</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Conflict Declaration Form */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Declare Conflict</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                Provide details about the conflict of interest
              </p>
            </div>

            {selectedAssignment ? (
              <div className="p-6">
                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Selected Project:</p>
                  <p className="font-semibold text-gray-900 dark:text-white">{selectedAssignment.project_title}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Team: {selectedAssignment.team_name} • {selectedAssignment.hackathon_name}
                  </p>
                </div>

                <div className="mb-6">
                  <label htmlFor="conflictReason" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Reason for Conflict <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="conflictReason"
                    rows={6}
                    value={conflictReason}
                    onChange={(e) => setConflictReason(e.target.value)}
                    placeholder="Please explain the nature of the conflict of interest. Be specific and detailed..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Minimum 20 characters required
                  </p>
                </div>

                <button
                  onClick={handleDeclareConflict}
                  disabled={submitting || conflictReason.trim().length < 20}
                  className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
                    submitting || conflictReason.trim().length < 20
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-red-600 text-white hover:bg-red-700'
                  }`}
                >
                  {submitting ? 'Declaring Conflict...' : 'Declare Conflict of Interest'}
                </button>
              </div>
            ) : (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400 dark:text-gray-500">👈</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400">Select an assignment from the list to declare a conflict</p>
              </div>
            )}
          </div>
        </div>

        {/* Already Declared Conflicts */}
        {assignments.length > 0 && (
          <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Note</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Only assignments with "assigned" status can have conflicts declared. 
              If you've already completed an evaluation or declared a conflict, it will not appear in the list above.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

