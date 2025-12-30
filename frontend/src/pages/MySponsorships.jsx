// src/pages/MySponsorships.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sponsorAPI } from '../services/api';
import SponsorDashboard from '../components/dashboards/SponsorDashboard';
import React from 'react';

export default function MySponsorships() {
  const [sponsorships, setSponsorships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [deleting, setDeleting] = useState({});

  useEffect(() => {
    loadSponsorships();
  }, [filter]);

  const loadSponsorships = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await sponsorAPI.getMySponsorships(params);
      setSponsorships(response.data.sponsorships || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load sponsorships:', err);
      setError(err.response?.data?.message || 'Failed to load sponsorships');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-[#0999B3]/20 text-[#0999B3]',
      active: 'bg-[#0999B3]/20 text-[#0999B3]',
      completed: 'bg-gray-100 text-gray-800',
      rejected: 'bg-[#0999B3]/20 text-[#0999B3]'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const handleDeleteSponsorship = async (sponsorshipId) => {
    if (!window.confirm('Are you sure you want to delete this sponsorship request? This action cannot be undone.')) {
      return;
    }

    setDeleting(prev => ({ ...prev, [sponsorshipId]: true }));
    setError(null);

    try {
      await sponsorAPI.deleteSponsorship(sponsorshipId);
      // Reload sponsorships after deletion
      await loadSponsorships();
    } catch (err) {
      console.error('Failed to delete sponsorship:', err);
      setError(err.response?.data?.message || 'Failed to delete sponsorship request');
    } finally {
      setDeleting(prev => ({ ...prev, [sponsorshipId]: false }));
    }
  };

  return (
    <SponsorDashboard>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Sponsorships</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">View and manage your hackathon sponsorships</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-2 border-b border-gray-200 dark:border-gray-700">
          {['all', 'pending', 'approved', 'active', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                filter === status
                  ? 'border-[#7C3AED] text-[#7C3AED] dark:text-[#7C3AED]'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-4">
            <p className="text-[#0999B3] dark:text-[#0999B3]">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] border-t-transparent"></div>
          </div>
        ) : sponsorships.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl text-gray-400 dark:text-gray-500">💼</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No sponsorships found</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              {filter === 'all' 
                ? "You haven't sponsored any hackathons yet."
                : `No ${filter} sponsorships found.`}
            </p>
            {filter === 'all' && (
              <Link
                to="/sponsor/request"
                className="inline-block bg-[#7C3AED] text-white px-6 py-3 rounded-lg hover:bg-[#6D28D9] transition-colors font-medium"
              >
                Request Sponsorship
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sponsorships.map((sponsorship) => (
              <div
                key={sponsorship.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {sponsorship.hackathon_name}
                  </h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    sponsorship.status === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300' :
                    sponsorship.status === 'approved' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                    sponsorship.status === 'active' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' :
                    sponsorship.status === 'completed' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                    'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                  }`}>
                    {sponsorship.status}
                  </span>
                </div>

                <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                  {sponsorship.hackathon_description}
                </p>

                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                  <div className="flex items-center">
                    <span className="w-5">💰</span>
                    <span>Tier: {sponsorship.tier_name || 'N/A'}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-5">💵</span>
                    <span>Amount: ${parseFloat(sponsorship.amount || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-5">📅</span>
                    <span>Requested: {new Date(sponsorship.sponsored_at).toLocaleDateString()}</span>
                  </div>
                  {sponsorship.start_date && (
                    <div className="flex items-center">
                      <span className="w-5">📆</span>
                      <span>Hackathon: {new Date(sponsorship.start_date).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <div className="flex space-x-2">
                  <Link
                    to={`/hackathons/${sponsorship.hackathon_id}`}
                    className="flex-1 bg-[#0999B3] text-white text-center py-2 px-4 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium"
                  >
                    View Hackathon
                  </Link>
                  {sponsorship.status === 'pending' && (
                    <button
                      onClick={() => handleDeleteSponsorship(sponsorship.id)}
                      disabled={deleting[sponsorship.id]}
                      className="bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deleting[sponsorship.id] ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SponsorDashboard>
  );
}
