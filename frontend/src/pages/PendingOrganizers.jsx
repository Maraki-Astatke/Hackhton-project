import { useState, useEffect } from 'react';
import { adminAPI, getImageUrl } from '../services/api';
import AdminDashboard from '../components/dashboards/AdminDashboard';
import React from 'react';

export default function PendingOrganizers() {
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState({});
  const [showRejectModal, setShowRejectModal] = useState(null);

  useEffect(() => {
    loadPendingOrganizers();
  }, []);

  const loadPendingOrganizers = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await adminAPI.getPendingOrganizers();
      setOrganizers(response.data.organizers || []);
    } catch (err) {
      console.error('Failed to load pending organizers:', err);
      setError(err.response?.data?.message || 'Failed to load pending organizers');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      setProcessingId(id);
      await adminAPI.approveOrganizer(id);
      // Reload the list
      await loadPendingOrganizers();
      alert('Organizer approved successfully!');
    } catch (err) {
      console.error('Failed to approve organizer:', err);
      alert(err.response?.data?.message || 'Failed to approve organizer');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    try {
      setProcessingId(id);
      const reason = rejectionReason[id] || '';
      await adminAPI.rejectOrganizer(id, reason);
      // Reload the list
      await loadPendingOrganizers();
      setShowRejectModal(null);
      setRejectionReason(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
      alert('Organizer rejected successfully!');
    } catch (err) {
      console.error('Failed to reject organizer:', err);
      alert(err.response?.data?.message || 'Failed to reject organizer');
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <AdminDashboard>
      <div className="space-y-4 sm:space-y-5 md:space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2">
            Pending Organizer Requests
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            Review and approve or reject organizer account requests
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 sm:p-4">
            <p className="text-sm sm:text-base text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-8 sm:py-12">
            <div className="animate-spin rounded-full h-8 w-8 sm:h-10 sm:w-10 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : organizers.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8 sm:p-10 md:p-12 text-center">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <span className="text-2xl sm:text-3xl text-gray-400 dark:text-gray-500">✅</span>
            </div>
            <h3 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 dark:text-white mb-1 sm:mb-2">No Pending Requests</h3>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">All organizer requests have been processed.</p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {organizers.map((organizer) => (
              <div
                key={organizer.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 sm:p-5 md:p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-3 sm:mb-4 gap-3 sm:gap-4">
                  <div className="flex items-start space-x-3 sm:space-x-4 flex-1 min-w-0">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
                      {organizer.profile_picture_url ? (
                        <img
                          src={getImageUrl(organizer.profile_picture_url)}
                          alt={organizer.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs sm:text-sm text-purple-600 dark:text-purple-300 font-semibold">
                          {organizer.username?.substring(0, 2).toUpperCase() || 'OR'}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1 sm:mb-2">
                        <h3 className="font-semibold text-base sm:text-lg md:text-xl text-gray-900 dark:text-white truncate">
                          {organizer.username}
                        </h3>
                        <span className="px-2 sm:px-3 py-0.5 sm:py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-xs font-medium rounded-full shrink-0">
                          Pending
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-2 break-all">{organizer.email}</p>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <span className="whitespace-nowrap">Registered: {formatDate(organizer.created_at)}</span>
                        {organizer.rejection_reason && (
                          <span className="text-red-600 dark:text-red-400 wrap-break-word">
                            Previously rejected: {organizer.rejection_reason}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <button
                    onClick={() => handleApprove(organizer.id)}
                    disabled={processingId === organizer.id}
                    className="flex-1 bg-[#0999B3] dark:bg-[#0999B3] text-white py-2 sm:py-2.5 px-4 rounded-lg hover:bg-[#0889a3] dark:hover:bg-[#0889a3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm sm:text-base"
                  >
                    {processingId === organizer.id ? 'Processing...' : '✓ Approve'}
                  </button>
                  <button
                    onClick={() => setShowRejectModal(organizer.id)}
                    disabled={processingId === organizer.id}
                    className="flex-1 bg-red-600 dark:bg-red-600 text-white py-2 sm:py-2.5 px-4 rounded-lg hover:bg-red-700 dark:hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm sm:text-base"
                  >
                    ✗ Reject
                  </button>
                </div>

                {/* Rejection Modal */}
                {showRejectModal === organizer.id && (
                  <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Rejection Reason (Optional)
                    </label>
                    <textarea
                      value={rejectionReason[organizer.id] || ''}
                      onChange={(e) => setRejectionReason(prev => ({
                        ...prev,
                        [organizer.id]: e.target.value
                      }))}
                      rows={3}
                      className="w-full px-2 sm:px-3 py-2 text-sm sm:text-base border border-gray-300 dark:border-gray-600 rounded-md shadow-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] mb-3"
                      placeholder="Enter reason for rejection..."
                    />
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <button
                        onClick={() => handleReject(organizer.id)}
                        disabled={processingId === organizer.id}
                        className="flex-1 bg-red-600 dark:bg-red-600 text-white py-2 sm:py-2.5 px-4 rounded-lg hover:bg-red-700 dark:hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm sm:text-base"
                      >
                        {processingId === organizer.id ? 'Processing...' : 'Confirm Rejection'}
                      </button>
                      <button
                        onClick={() => {
                          setShowRejectModal(null);
                          setRejectionReason(prev => {
                            const newState = { ...prev };
                            delete newState[organizer.id];
                            return newState;
                          });
                        }}
                        disabled={processingId === organizer.id}
                        className="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 sm:py-2.5 px-4 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm sm:text-base"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminDashboard>
  );
}
