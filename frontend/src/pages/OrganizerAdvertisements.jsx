// src/pages/OrganizerAdvertisements.jsx
import { useState, useEffect } from 'react';
import { organizerAdvertisementAPI, getImageUrl } from '../services/api';
import OrganizerDashboard from '../components/dashboards/OrganizerDashboard';
import React from 'react';

export default function OrganizerAdvertisements() {
  const [advertisements, setAdvertisements] = useState([]);
  const [stats, setStats] = useState({
    pending_count: 0,
    active_count: 0,
    rejected_count: 0,
    paused_count: 0,
    total_count: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  // actionLoading removed - no longer needed

  useEffect(() => {
    loadData();
  }, [filter]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = filter !== 'all' ? { status: filter } : {};
      const [adsRes, statsRes] = await Promise.all([
        organizerAdvertisementAPI.getAllAdvertisements(params),
        organizerAdvertisementAPI.getAdvertisementStats()
      ]);
      
      setAdvertisements(adsRes.data.advertisements || []);
      setStats(statsRes.data.stats || {});
    } catch (err) {
      console.error('Failed to load data:', err);
      setError(err.response?.data?.message || 'Failed to load advertisements');
    } finally {
      setLoading(false);
    }
  };

  // Approval functionality removed - now handled by admin

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      active: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      paused: 'bg-gray-100 text-gray-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <OrganizerDashboard>
      <div className="space-y-6 lg:space-y-8">
        {/* Header Section */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Advertisement View</h1>
          <p className="text-gray-600 dark:text-gray-400 text-lg">View sponsor advertisements (approval handled by admin)</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-medium">Total</div>
            <div className="text-3xl font-bold text-gray-900 dark:text-white">{stats.total_count || 0}</div>
          </div>
          <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-sm text-yellow-700 dark:text-yellow-300 mb-2 font-medium">Pending</div>
            <div className="text-3xl font-bold text-yellow-800 dark:text-yellow-300">{stats.pending_count || 0}</div>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-sm text-green-700 dark:text-green-300 mb-2 font-medium">Active</div>
            <div className="text-3xl font-bold text-green-800 dark:text-green-300">{stats.active_count || 0}</div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-sm text-red-700 dark:text-red-300 mb-2 font-medium">Rejected</div>
            <div className="text-3xl font-bold text-red-800 dark:text-red-300">{stats.rejected_count || 0}</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-700 pb-2 overflow-x-auto">
          {['all', 'pending', 'active', 'rejected', 'paused'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'border-[#0999B3] text-[#0999B3] dark:text-[#0999B3]'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : advertisements.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl text-gray-400">📢</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No advertisements found</h3>
            <p className="text-gray-500 dark:text-gray-400">No advertisements match the current filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
            {advertisements.map((ad) => (
              <div
                key={ad.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 lg:p-7 hover:shadow-lg transition-all duration-200 flex flex-col"
              >
                {ad.image_url && (
                  <img
                    src={getImageUrl(ad.image_url)}
                    alt={ad.title}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                )}
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex-1">{ad.title}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ml-2 ${getStatusBadge(ad.status)}`}>
                    {ad.status}
                  </span>
                </div>
                {ad.description && (
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">{ad.description}</p>
                )}
                
                {/* Sponsor Info */}
                {ad.sponsor_username && (
                  <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                      {ad.sponsor_logo && (
                        <img
                          src={getImageUrl(ad.sponsor_logo)}
                          alt={ad.company_name || ad.sponsor_username}
                          className="w-6 h-6 rounded object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      )}
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <div className="font-medium">{ad.company_name || ad.sponsor_username}</div>
                        {ad.sponsor_email && (
                          <div className="text-gray-500 dark:text-gray-500">{ad.sponsor_email}</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Type:</span>
                    <span className="capitalize">{ad.ad_type}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Budget:</span>
                    <span>${parseFloat(ad.budget || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">Period:</span>
                    <span className="text-xs">{new Date(ad.start_date).toLocaleDateString()} - {new Date(ad.end_date).toLocaleDateString()}</span>
                  </div>
                  {ad.created_at && (
                    <div className="text-xs text-gray-500 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-gray-700">
                      Created: {new Date(ad.created_at).toLocaleDateString()}
                    </div>
                  )}
                </div>

                {/* Status Display Only - Approval handled by Admin */}
                {ad.status === 'pending' && (
                  <div className="text-center text-sm text-yellow-600 dark:text-yellow-400 font-medium py-2 border-t border-gray-200 dark:border-gray-700 pt-2 mt-auto">
                    ⏳ Pending Admin Approval
                  </div>
                )}
                {ad.status === 'active' && (
                  <div className="text-center text-sm text-green-600 dark:text-green-400 font-medium py-2 border-t border-gray-200 dark:border-gray-700 pt-2 mt-auto">
                    ✓ Approved and Active
                  </div>
                )}
                {ad.status === 'rejected' && (
                  <div className="text-center text-sm text-red-600 dark:text-red-400 font-medium py-2 border-t border-gray-200 dark:border-gray-700 pt-2 mt-auto">
                    ✗ Rejected
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </OrganizerDashboard>
  );
}

