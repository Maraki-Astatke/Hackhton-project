import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { organizerSponsorshipAPI, hackathonAPI, sponsorAPI, getImageUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import OrganizerDashboard from '../components/dashboards/OrganizerDashboard';
import React from 'react';

export default function OrganizerSponsorships() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processing, setProcessing] = useState({});
  const [showAddSponsorModal, setShowAddSponsorModal] = useState(false);
  const [tiers, setTiers] = useState([]);
  const [sponsors, setSponsors] = useState([]);
  const [loadingTiers, setLoadingTiers] = useState(true);
  const [addSponsorForm, setAddSponsorForm] = useState({
    sponsor_id: '',
    tier_id: '',
    amount: ''
  });
  const [addingSponsor, setAddingSponsor] = useState(false);

  useEffect(() => {
    if (!isOrganizer) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
    loadTiers();
    loadSponsors();
  }, [isOrganizer, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadRequests();
    }
  }, [selectedHackathon, statusFilter]);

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
      setError(error.response?.data?.message || 'Failed to load hackathons. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadRequests = async () => {
    if (!selectedHackathon) return;

    try {
      setRequestsLoading(true);
      setError('');
      const params = {
        hackathon_id: selectedHackathon,
        ...(statusFilter !== 'all' && { status: statusFilter })
      };
      const response = await organizerSponsorshipAPI.getSponsorshipRequests(params);
      
      setRequests(response.data.requests || []);
    } catch (error) {
      console.error('Failed to load sponsorship requests:', error);
      setError(error.response?.data?.message || 'Failed to load sponsorship requests. Please try again.');
    } finally {
      setRequestsLoading(false);
    }
  };

  const handleApprove = async (requestId) => {
    if (!window.confirm('Are you sure you want to approve this sponsorship request?')) {
      return;
    }

    setProcessing(prev => ({ ...prev, [requestId]: 'approving' }));
    setError('');
    setSuccess('');

    try {
      await organizerSponsorshipAPI.approveSponsorshipRequest(requestId);
      setSuccess('Sponsorship request approved successfully!');
      await loadRequests();
    } catch (error) {
      console.error('Failed to approve request:', error);
      setError(error.response?.data?.message || 'Failed to approve sponsorship request.');
    } finally {
      setProcessing(prev => ({ ...prev, [requestId]: null }));
    }
  };

  const handleReject = async (requestId) => {
    if (!window.confirm('Are you sure you want to reject this sponsorship request?')) {
      return;
    }

    setProcessing(prev => ({ ...prev, [requestId]: 'rejecting' }));
    setError('');
    setSuccess('');

    try {
      await organizerSponsorshipAPI.rejectSponsorshipRequest(requestId);
      setSuccess('Sponsorship request rejected successfully!');
      await loadRequests();
    } catch (error) {
      console.error('Failed to reject request:', error);
      setError(error.response?.data?.message || 'Failed to reject sponsorship request.');
    } finally {
      setProcessing(prev => ({ ...prev, [requestId]: null }));
    }
  };

  const loadTiers = async () => {
    try {
      setLoadingTiers(true);
      const response = await sponsorAPI.getSponsorshipTiers();
      // Sort tiers from highest to lowest (Platinum, Gold, Silver, Bronze)
      const sortedTiers = (response.data.tiers || []).sort((a, b) => {
        return parseFloat(b.min_amount) - parseFloat(a.min_amount);
      });
      setTiers(sortedTiers);
    } catch (error) {
      console.error('Failed to load tiers:', error);
      setError('Failed to load sponsorship tiers. Please refresh the page.');
      setTiers([]);
    } finally {
      setLoadingTiers(false);
    }
  };

  const loadSponsors = async () => {
    try {
      const response = await organizerSponsorshipAPI.getAllSponsors();
      setSponsors(response.data.sponsors || []);
    } catch (error) {
      console.error('Failed to load sponsors:', error);
    }
  };

  const handleAddSponsor = async (e) => {
    e.preventDefault();
    if (!selectedHackathon) {
      setError('Please select a hackathon first');
      return;
    }

    // Validation
    if (!addSponsorForm.sponsor_id) {
      setError('Please select a sponsor');
      return;
    }
    if (!addSponsorForm.tier_id) {
      setError('Please select a sponsorship tier');
      return;
    }
    if (!addSponsorForm.amount || parseFloat(addSponsorForm.amount) <= 0) {
      setError('Please enter a valid sponsorship amount');
      return;
    }

    setAddingSponsor(true);
    setError('');
    setSuccess('');

    try {
      // Ensure all values are properly converted
      const tierId = addSponsorForm.tier_id ? parseInt(addSponsorForm.tier_id) : null;
      const sponsorId = addSponsorForm.sponsor_id ? parseInt(addSponsorForm.sponsor_id) : null;
      const amount = addSponsorForm.amount ? parseFloat(addSponsorForm.amount) : null;

      if (!tierId || !sponsorId || !amount) {
        setError('Please fill in all required fields');
        setAddingSponsor(false);
        return;
      }

      await organizerSponsorshipAPI.addSponsorToHackathon({
        hackathon_id: selectedHackathon,
        sponsor_id: sponsorId,
        tier_id: tierId,
        amount: amount
      });
      setSuccess('Sponsor added successfully!');
      setShowAddSponsorModal(false);
      setAddSponsorForm({ sponsor_id: '', tier_id: '', amount: '' });
      await loadRequests();
    } catch (error) {
      console.error('Failed to add sponsor:', error);
      setError(error.response?.data?.message || 'Failed to add sponsor.');
    } finally {
      setAddingSponsor(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      approved: 'bg-green-100 text-green-800 border border-green-300',
      rejected: 'bg-red-100 text-red-800 border border-red-300',
      active: 'bg-blue-100 text-blue-800 border border-blue-300',
      completed: 'bg-gray-100 text-gray-800 border border-gray-300'
    };
    return badges[status] || 'bg-gray-100 text-gray-800 border border-gray-300';
  };

  const getPaymentStatusBadge = (paymentStatus) => {
    const badges = {
      unpaid: 'bg-gray-100 text-gray-800 border border-gray-300',
      pending: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      processing: 'bg-blue-100 text-blue-800 border border-blue-300',
      paid: 'bg-green-100 text-green-800 border border-green-300',
      failed: 'bg-red-100 text-red-800 border border-red-300',
      refunded: 'bg-orange-100 text-orange-800 border border-orange-300',
      cancelled: 'bg-gray-100 text-gray-800 border border-gray-300'
    };
    return badges[paymentStatus] || 'bg-gray-100 text-gray-800 border border-gray-300';
  };

  if (loading) {
    return (
      <OrganizerDashboard>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
        </div>
      </OrganizerDashboard>
    );
  }

  const selectedHackathonData = hackathons.find(
    h => h.id === selectedHackathon
  );

  return (
    <OrganizerDashboard>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sponsorship Requests</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Review and manage sponsorship requests for your hackathons
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
            {success}
          </div>
        )}

        {hackathons.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400">🏆</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Hackathons Created</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm">
              You haven't created any hackathons yet. Once you create hackathons, sponsorship requests will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hackathon Selector and Status Filter */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Manage Sponsorships</h2>
                <button
                  onClick={() => setShowAddSponsorModal(true)}
                  className="bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#08819A] transition-colors font-medium"
                >
                  + Add Sponsor
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Select Hackathon
                  </label>
                  <select
                    value={selectedHackathon || ''}
                    onChange={(e) => setSelectedHackathon(parseInt(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                  >
                    {hackathons.map((hackathon) => (
                      <option key={hackathon.id} value={hackathon.id}>
                        {hackathon.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Filter by Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Hackathon Info */}
            {selectedHackathonData && (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {selectedHackathonData.name}
                </h2>
                {selectedHackathonData.description && (
                  <p className="text-gray-600 dark:text-gray-400 mb-4">{selectedHackathonData.description}</p>
                )}
                <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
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
                    selectedHackathonData.status === 'published' 
                      ? 'bg-green-100 text-green-800'
                      : selectedHackathonData.status === 'ongoing'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedHackathonData.status}
                  </span>
                </div>
              </div>
            )}

            {/* Requests List */}
            {requestsLoading ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                </div>
              </div>
            ) : requests.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400">💼</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Sponsorship Requests</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm">
                  {statusFilter !== 'all' 
                    ? `No ${statusFilter} sponsorship requests found for this hackathon.`
                    : 'No sponsorship requests found for this hackathon yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((request) => (
                  <div
                    key={request.id}
                    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        {/* Company Info */}
                        <div className="flex items-start space-x-4 mb-4">
                          {request.company_logo_url ? (
                            <img
                              src={getImageUrl(request.company_logo_url)}
                              alt={request.company_name}
                              className="w-16 h-16 rounded-lg object-cover border border-gray-200"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div
                            className={`w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-xl ${
                              request.company_logo_url ? 'hidden' : ''
                            }`}
                            style={{ backgroundColor: '#0999B3' }}
                          >
                            {request.company_name ? request.company_name.substring(0, 2).toUpperCase() : 'SP'}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                {request.company_name || 'Unknown Company'}
                              </h3>
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${getStatusBadge(request.status)}`}>
                                {request.status === 'approved' && '✓ '}
                                {request.status === 'rejected' && '✗ '}
                                {request.status}
                              </span>
                            </div>
                            {request.company_email && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                                📧 {request.company_email}
                              </p>
                            )}
                            {request.company_website && (
                              <a
                                href={request.company_website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-[#0999B3] dark:text-[#0999B3] hover:underline"
                              >
                                🌐 {request.company_website}
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Sponsorship Details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Tier</p>
                            <p className="font-semibold text-gray-900 dark:text-white">{request.tier_name}</p>
                            {request.tier_description && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{request.tier_description}</p>
                            )}
                          </div>
                          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Amount</p>
                            <p className="font-semibold text-gray-900 dark:text-white text-lg">
                              ${parseFloat(request.amount).toLocaleString()}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Min: ${parseFloat(request.tier_min_amount).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* Payment Information */}
                        {request.status === 'approved' && (
                          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-semibold text-gray-900 dark:text-white">Payment Status</h4>
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${getPaymentStatusBadge(request.payment_status || 'unpaid')}`}>
                                {request.payment_status === 'paid' && '✓ '}
                                {request.payment_status || 'unpaid'}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                              {request.payment_gateway && (
                                <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Payment Gateway</p>
                                  <p className="font-medium text-gray-900 dark:text-white capitalize">
                                    {request.payment_gateway === 'stripe' ? '💳 Stripe' : request.payment_gateway === 'chapa' ? '📱 Chapa' : request.payment_gateway}
                                  </p>
                                </div>
                              )}
                              {request.payment_date && (
                                <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Payment Date</p>
                                  <p className="font-medium text-gray-900 dark:text-white">
                                    {new Date(request.payment_date).toLocaleDateString()} {new Date(request.payment_date).toLocaleTimeString()}
                                  </p>
                                </div>
                              )}
                              {request.payment_amount && (
                                <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Amount Paid</p>
                                  <p className="font-medium text-gray-900 dark:text-white">
                                    {request.payment_currency || 'USD'} {parseFloat(request.payment_amount).toLocaleString()}
                                  </p>
                                </div>
                              )}
                              {request.payment_transaction_id && (
                                <div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Transaction ID</p>
                                  <p className="font-mono text-xs text-gray-700 dark:text-gray-300 break-all">
                                    {request.payment_transaction_id}
                                  </p>
                                </div>
                              )}
                              {request.payment_receipt_url && (
                                <div className="md:col-span-2">
                                  <a
                                    href={request.payment_receipt_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#0999B3] dark:text-[#0999B3] hover:underline text-sm font-medium"
                                  >
                                    📄 View Receipt
                                  </a>
                                </div>
                              )}
                            </div>
                            {request.payment_status === 'unpaid' && (
                              <p className="text-xs text-amber-600 dark:text-amber-400 mt-3">
                                ⏳ Waiting for sponsor to complete payment
                              </p>
                            )}
                          </div>
                        )}

                        {/* Request Info */}
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                          <span>
                            📅 Requested: {request.sponsored_at 
                              ? new Date(request.sponsored_at).toLocaleDateString()
                              : request.created_at 
                              ? new Date(request.created_at).toLocaleDateString()
                              : 'N/A'}
                          </span>
                          {(request.updated_at && request.updated_at !== (request.sponsored_at || request.created_at)) && (
                            <span>
                              Updated: {new Date(request.updated_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      {request.status === 'pending' && (
                        <div className="flex flex-col space-y-2 ml-4">
                          <button
                            onClick={() => handleApprove(request.id)}
                            disabled={processing[request.id] === 'approving'}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            {processing[request.id] === 'approving' ? 'Approving...' : 'Approve'}
                          </button>
                          <button
                            onClick={() => handleReject(request.id)}
                            disabled={processing[request.id] === 'rejecting'}
                            className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#08819A] transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            {processing[request.id] === 'rejecting' ? 'Rejecting...' : 'Reject'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Sponsor Modal */}
      {showAddSponsorModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowAddSponsorModal(false);
            setAddSponsorForm({ sponsor_id: '', tier_id: '', amount: '' });
          }}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Sponsor to Hackathon</h2>
              <button
                onClick={() => {
                  setShowAddSponsorModal(false);
                  setAddSponsorForm({ sponsor_id: '', tier_id: '', amount: '' });
                }}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSponsor} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Sponsor
                </label>
                <select
                  required
                  value={addSponsorForm.sponsor_id}
                  onChange={(e) => setAddSponsorForm({ ...addSponsorForm, sponsor_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                >
                  <option value="">Choose a sponsor...</option>
                  {sponsors.map((sponsor) => (
                    <option key={sponsor.id} value={sponsor.id}>
                      {sponsor.company_name || sponsor.username} {sponsor.email ? `(${sponsor.email})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Select the sponsor you want to add to this hackathon
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Sponsorship Tier
                </label>
                <select
                  required
                  value={addSponsorForm.tier_id || ''}
                  onChange={(e) => {
                    const tierValue = e.target.value;
                    if (!tierValue) {
                      setAddSponsorForm({ 
                        ...addSponsorForm, 
                        tier_id: '',
                        amount: ''
                      });
                      return;
                    }
                    const selectedTier = tiers.find(t => t.id === parseInt(tierValue) || String(t.id) === String(tierValue));
                    setAddSponsorForm({ 
                      ...addSponsorForm, 
                      tier_id: tierValue,
                      amount: selectedTier ? String(selectedTier.min_amount) : ''
                    });
                  }}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                  disabled={loadingTiers || tiers.length === 0}
                >
                  <option value="">Choose a tier...</option>
                  {loadingTiers ? (
                    <option disabled>Loading tiers...</option>
                  ) : tiers.length > 0 ? (
                    tiers.map((tier) => (
                      <option key={tier.id} value={tier.id}>
                        {tier.name} - Min: ${parseFloat(tier.min_amount).toLocaleString()}
                      </option>
                    ))
                  ) : (
                    <option disabled>No tiers available</option>
                  )}
                </select>
                {loadingTiers && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Loading tiers...
                  </p>
                )}
                {!loadingTiers && tiers.length === 0 && (
                  <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                    No sponsorship tiers available. Please contact support.
                  </p>
                )}
                {addSponsorForm.tier_id && (() => {
                  const selectedTier = tiers.find(t => String(t.id) === String(addSponsorForm.tier_id) || t.id === parseInt(addSponsorForm.tier_id));
                  return selectedTier ? (
                    <div className="mt-2 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                      <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                        <strong>{selectedTier.name}:</strong> {selectedTier.description || 'Premium sponsorship tier'}
                      </p>
                      {selectedTier.benefits && selectedTier.benefits.length > 0 && (
                        <ul className="text-xs text-gray-600 dark:text-gray-400 list-disc list-inside mt-1">
                          {selectedTier.benefits.slice(0, 3).map((benefit, idx) => (
                            <li key={idx}>{benefit}</li>
                          ))}
                          {selectedTier.benefits.length > 3 && (
                            <li>+{selectedTier.benefits.length - 3} more benefits</li>
                          )}
                        </ul>
                      )}
                    </div>
                  ) : null;
                })()}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Amount ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={addSponsorForm.amount}
                  onChange={(e) => setAddSponsorForm({ ...addSponsorForm, amount: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                  placeholder="Enter sponsorship amount"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSponsorModal(false);
                    setAddSponsorForm({ sponsor_id: '', tier_id: '', amount: '' });
                  }}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSponsor}
                  className="flex-1 bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#08819A] transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {addingSponsor ? 'Adding...' : 'Add Sponsor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </OrganizerDashboard>
  );
}

