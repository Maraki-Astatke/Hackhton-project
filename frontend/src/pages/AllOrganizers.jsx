import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI, getImageUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import AdminDashboard from '../components/dashboards/AdminDashboard';
import React from 'react';

export default function AllOrganizers() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'pending', 'approved'
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState({});
  const [showRejectModal, setShowRejectModal] = useState(null);

  const loadOrganizers = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await adminAPI.getAllOrganizers(statusFilter === 'all' ? 'all' : statusFilter);
      setOrganizers(response.data.organizers || []);
    } catch (error) {
      console.error('Failed to load organizers:', error);
      setError(error.response?.data?.message || 'Failed to load organizers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      navigate('/dashboard');
      return;
    }
    loadOrganizers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, navigate, statusFilter]);

  const handleApprove = async (id) => {
    try {
      setProcessingId(id);
      await adminAPI.approveOrganizer(id);
      await loadOrganizers();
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
      await loadOrganizers();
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
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <AdminDashboard>
      <div className="space-y-4 sm:space-y-5 md:space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">All Organizers</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
              View all organizer accounts and their approval status
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-1">
          <div className="flex space-x-1">
            {['all', 'pending', 'approved'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`flex-1 px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                  statusFilter === status
                    ? 'bg-[#0999B3] text-white'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm sm:text-base">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-8 sm:py-12">
            <div className="animate-spin rounded-full h-8 w-8 sm:h-10 sm:w-10 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : organizers.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8 sm:p-10 md:p-12 text-center">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <span className="text-2xl sm:text-3xl text-gray-400 dark:text-gray-500">👥</span>
            </div>
            <h3 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 dark:text-white mb-1 sm:mb-2">No Organizers Found</h3>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
              {statusFilter === 'pending' 
                ? 'No pending organizer requests.'
                : statusFilter === 'approved'
                ? 'No approved organizers yet.'
                : 'No organizers found.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden space-y-3 sm:space-y-4">
              {organizers.map((organizer) => (
                <div
                  key={organizer.id}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 sm:p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3 sm:mb-4">
                    <div className="flex items-start space-x-3 sm:space-x-4 flex-1 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-full flex items-center justify-center text-white font-semibold overflow-hidden shrink-0">
                        {organizer.profile_picture_url ? (
                          <img
                            src={getImageUrl(organizer.profile_picture_url)}
                            alt={organizer.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs sm:text-sm">{organizer.username?.substring(0, 2).toUpperCase() || 'OR'}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold text-base sm:text-lg text-gray-900 dark:text-white truncate">
                            {organizer.username}
                          </h3>
                          <span className={`px-2 py-0.5 sm:py-1 text-xs font-medium rounded-full shrink-0 ${
                            organizer.is_approved
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                              : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                          }`}>
                            {organizer.is_approved ? 'Approved' : 'Pending'}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-2 break-all">{organizer.email}</p>
                        <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                          <div>Registered: {formatDate(organizer.created_at)}</div>
                          <div>
                            {statusFilter === 'approved' ? 'Approved' : statusFilter === 'pending' ? 'Requested' : 'Last Action'}: {
                              organizer.is_approved 
                                ? formatDate(organizer.approved_at)
                                : formatDate(organizer.created_at)
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {!organizer.is_approved && (
                    <div className="flex flex-col gap-2 sm:gap-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(organizer.id)}
                          disabled={processingId === organizer.id}
                          className="flex-1 bg-[#0999B3] text-white py-2 px-3 sm:px-4 rounded-lg hover:bg-[#0889a3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-xs sm:text-sm"
                        >
                          {processingId === organizer.id ? 'Processing...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => setShowRejectModal(organizer.id)}
                          disabled={processingId === organizer.id}
                          className="flex-1 bg-red-600 text-white py-2 px-3 sm:px-4 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-xs sm:text-sm"
                        >
                          Reject
                        </button>
                      </div>

                      {showRejectModal === organizer.id && (
                        <div className="mt-2 p-3 sm:p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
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
                            className="w-full px-2 sm:px-3 py-2 text-xs sm:text-sm border border-gray-300 dark:border-gray-600 rounded-md shadow-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] mb-3"
                            placeholder="Enter reason for rejection..."
                          />
                          <div className="flex flex-col sm:flex-row gap-2">
                            <button
                              onClick={() => handleReject(organizer.id)}
                              disabled={processingId === organizer.id}
                              className="flex-1 bg-red-600 dark:bg-red-600 text-white py-2 px-3 sm:px-4 rounded-lg hover:bg-red-700 dark:hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-xs sm:text-sm"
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
                              className="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 px-3 sm:px-4 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-xs sm:text-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Organizer
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Registered
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {statusFilter === 'approved' ? 'Approved' : statusFilter === 'pending' ? 'Requested' : 'Last Action'}
                      </th>
                      <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {organizers.map((organizer) => (
                      <React.Fragment key={organizer.id}>
                        <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-10 h-10 bg-[#0999B3] rounded-full flex items-center justify-center text-white font-semibold overflow-hidden shrink-0">
                                {organizer.profile_picture_url ? (
                                  <img
                                    src={getImageUrl(organizer.profile_picture_url)}
                                    alt={organizer.username}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs">{organizer.username?.substring(0, 2).toUpperCase() || 'OR'}</span>
                                )}
                              </div>
                              <div className="ml-3 lg:ml-4">
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {organizer.username}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-600 dark:text-gray-400">{organizer.email}</div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              organizer.is_approved
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                            }`}>
                              {organizer.is_approved ? 'Approved' : 'Pending'}
                            </span>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(organizer.created_at)}
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {organizer.is_approved 
                              ? formatDate(organizer.approved_at)
                              : formatDate(organizer.created_at)}
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm">
                            {!organizer.is_approved ? (
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleApprove(organizer.id)}
                                  disabled={processingId === organizer.id}
                                  className="px-3 py-1.5 bg-[#0999B3] text-white text-xs font-medium rounded hover:bg-[#0889a3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {processingId === organizer.id ? 'Processing...' : 'Approve'}
                                </button>
                                <button
                                  onClick={() => setShowRejectModal(organizer.id)}
                                  disabled={processingId === organizer.id}
                                  className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500 text-xs">—</span>
                            )}
                          </td>
                        </tr>
                        {showRejectModal === organizer.id && !organizer.is_approved && (
                          <tr>
                            <td colSpan="6" className="px-4 lg:px-6 py-4 bg-gray-50 dark:bg-gray-700/50">
                              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  Rejection Reason (Optional)
                                </label>
                                <textarea
                                  value={rejectionReason[organizer.id] || ''}
                                  onChange={(e) => setRejectionReason(prev => ({
                                    ...prev,
                                    [organizer.id]: e.target.value
                                  }))}
                                  rows={3}
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] mb-3"
                                  placeholder="Enter reason for rejection..."
                                />
                                <div className="flex space-x-3">
                                  <button
                                    onClick={() => handleReject(organizer.id)}
                                    disabled={processingId === organizer.id}
                                    className="flex-1 bg-red-600 dark:bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 dark:hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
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
                                    className="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 px-4 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminDashboard>
  );
}
