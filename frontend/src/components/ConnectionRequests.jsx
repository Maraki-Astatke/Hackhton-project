// src/components/ConnectionRequests.jsx
import { useState, useEffect, useRef } from 'react';
import { teamAPI, userAPI, getImageUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ConnectionRequests({ teamId = null, isParticipant = false, shouldLoad = false }) {
  const { user, isSponsor } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [responseMessage, setResponseMessage] = useState({});
  const [canApprove, setCanApprove] = useState(false);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    // Reset the ref when shouldLoad changes
    if (!shouldLoad) {
      hasLoadedRef.current = false;
      setLoading(false);
      setRequests([]);
      setError('');
      return;
    }

    // Prevent multiple loads
    if (hasLoadedRef.current) {
      return;
    }

    // Only load requests if we have the necessary data and shouldLoad is true
    if (shouldLoad && (isParticipant || (teamId && teamId > 0))) {
      hasLoadedRef.current = true;
      loadRequests();
    } else {
      setLoading(false);
    }
  }, [teamId, isParticipant, shouldLoad]);

  const loadRequests = async () => {
    // Don't make API call if shouldLoad is false
    if (!shouldLoad) {
      setLoading(false);
      setRequests([]);
      setError('');
      return;
    }

    // Don't make API call if we don't have the necessary data
    if (!isParticipant && (!teamId || teamId <= 0)) {
      setLoading(false);
      return;
    }

    // Early return - don't proceed if shouldLoad is false
    if (!shouldLoad) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      let response;
      
      if (isParticipant) {
        response = await userAPI.getConnectionRequests();
        setCanApprove(true); // Participants can always approve their own requests
      } else if (teamId && shouldLoad) {
        // Only make API call if shouldLoad is true
        try {
          response = await teamAPI.getConnectionRequests(teamId);
          setCanApprove(response.data.canApprove || false); // Only team leads can approve
        } catch (err) {
          // If 403, user is not a team member - handle gracefully without logging
          if (err.response?.status === 403) {
            setError('You must be a team member to view connection requests');
            setRequests([]);
            setLoading(false);
            return;
          }
          throw err; // Re-throw other errors
        }
      } else {
        setLoading(false);
        return;
      }

      setRequests(response.data.requests || []);
    } catch (err) {
      // Silently handle 403 errors - don't log them
      if (err.response?.status === 403) {
        setError('You must be a team member to view connection requests');
        setRequests([]);
        setLoading(false);
        return;
      }
      // Only log non-403 errors
      console.error('Failed to load connection requests:', err);
      setError(err.response?.data?.message || 'Failed to load connection requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId) => {
    try {
      setProcessingId(requestId);
      const responseMsg = responseMessage[requestId] || '';
      
      let response;
      if (isParticipant) {
        response = await userAPI.approveConnectionRequest(requestId, {
          response_message: responseMsg
        });
      } else if (teamId) {
        response = await teamAPI.approveConnectionRequest(teamId, requestId, {
          response_message: responseMsg
        });
      }

      // Reload requests
      await loadRequests();
      
      // Show success message
      alert('Connection request approved! Chat has been enabled.');
    } catch (err) {
      console.error('Failed to approve request:', err);
      alert(err.response?.data?.message || 'Failed to approve connection request');
    } finally {
      setProcessingId(null);
      setResponseMessage(prev => {
        const newState = { ...prev };
        delete newState[requestId];
        return newState;
      });
    }
  };

  const handleDecline = async (requestId) => {
    try {
      setProcessingId(requestId);
      const responseMsg = responseMessage[requestId] || '';
      
      let response;
      if (isParticipant) {
        response = await userAPI.declineConnectionRequest(requestId, {
          response_message: responseMsg
        });
      } else if (teamId) {
        response = await teamAPI.declineConnectionRequest(teamId, requestId, {
          response_message: responseMsg
        });
      }

      // Reload requests
      await loadRequests();
      
      alert('Connection request declined.');
    } catch (err) {
      console.error('Failed to decline request:', err);
      alert(err.response?.data?.message || 'Failed to decline connection request');
    } finally {
      setProcessingId(null);
      setResponseMessage(prev => {
        const newState = { ...prev };
        delete newState[requestId];
        return newState;
      });
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
      approved: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
      declined: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
      expired: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
    };
    return styles[status] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300';
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] dark:border-[#7C3AED] border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-300">{error}</p>
      </div>
    );
  }

  const pendingRequests = requests.filter(req => req.status === 'pending');
  const otherRequests = requests.filter(req => req.status !== 'pending');

  return (
    <div className="space-y-6">
      {/* Pending Requests */}
      {pendingRequests.length > 0 ? (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Pending Requests ({pendingRequests.length})
          </h3>
          <div className="space-y-4">
            {pendingRequests.map((request) => (
              <div
                key={request.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 hover:shadow-md dark:hover:shadow-gray-900/50 transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4 flex-1">
                    {request.sponsor_logo ? (
                      <img
                        src={getImageUrl(request.sponsor_logo)}
                        alt={request.sponsor_username}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-[#7C3AED] rounded-full flex items-center justify-center text-white font-semibold">
                        {request.sponsor_username?.substring(0, 2).toUpperCase() || 'SP'}
                      </div>
                    )}
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {request.company_name || request.sponsor_username}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{request.sponsor_username}</p>
                      {request.project_name && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Regarding: {request.project_name || request.project_title}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {formatDate(request.created_at)}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(request.status)}`}>
                    {request.status}
                  </span>
                </div>

                {request.message && (
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{request.message}</p>
                  </div>
                )}

                {canApprove ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Response Message (Optional)
                      </label>
                      <textarea
                        value={responseMessage[request.id] || ''}
                        onChange={(e) => setResponseMessage(prev => ({
                          ...prev,
                          [request.id]: e.target.value
                        }))}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-[#7C3AED] focus:border-[#7C3AED] dark:focus:ring-[#7C3AED] dark:focus:border-[#7C3AED]"
                        placeholder="Add a message to your response..."
                      />
                    </div>

                    <div className="flex space-x-3">
                      <button
                        onClick={() => handleApprove(request.id)}
                        disabled={processingId === request.id}
                        className="flex-1 bg-[#1AC6E0] dark:bg-[#1AC6E0] text-white py-2 px-4 rounded-lg hover:bg-[#0DB3CC] dark:hover:bg-[#0DB3CC] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                      >
                        {processingId === request.id ? 'Processing...' : '✓ Approve'}
                      </button>
                      <button
                        onClick={() => handleDecline(request.id)}
                        disabled={processingId === request.id}
                        className="flex-1 bg-[#077A8F] dark:bg-[#077A8F] text-white py-2 px-4 rounded-lg hover:bg-[#055A6B] dark:hover:bg-[#055A6B] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                      >
                        {processingId === request.id ? 'Processing...' : '✗ Decline'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <p className="text-sm text-blue-800 dark:text-blue-300">
                      ⓘ Only the team lead can approve or decline connection requests. Contact your team lead to respond to this request.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl text-gray-400 dark:text-gray-500">📬</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No pending requests</h3>
          <p className="text-gray-500 dark:text-gray-400">Connection requests from sponsors will appear here.</p>
        </div>
      )}

      {/* Other Requests (Approved/Declined) */}
      {otherRequests.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Previous Requests ({otherRequests.length})
          </h3>
          <div className="space-y-3">
            {otherRequests.map((request) => (
              <div
                key={request.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {request.sponsor_logo ? (
                      <img
                        src={getImageUrl(request.sponsor_logo)}
                        alt={request.sponsor_username}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-[#7C3AED] rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {request.sponsor_username?.substring(0, 2).toUpperCase() || 'SP'}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {request.company_name || request.sponsor_username}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(request.responded_at || request.created_at)}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(request.status)}`}>
                    {request.status}
                  </span>
                </div>
                {request.response_message && (
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 ml-[52px]">{request.response_message}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

