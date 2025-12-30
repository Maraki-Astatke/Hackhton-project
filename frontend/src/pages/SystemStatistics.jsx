import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import AdminDashboard from '../components/dashboards/AdminDashboard';
import React from 'react';

export default function SystemStatistics() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [systemStats, setSystemStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      navigate('/dashboard');
      return;
    }
    loadSystemStats();
  }, [isAdmin, navigate]);

  const loadSystemStats = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await adminAPI.getStats();
      setSystemStats(response.data.stats || null);
    } catch (error) {
      console.error('Failed to load system statistics:', error);
      setError(error.response?.data?.message || 'Failed to load system statistics');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminDashboard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">System Statistics</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Overview of platform statistics and user metrics
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : !systemStats ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400 dark:text-gray-500">📊</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Statistics Available</h3>
            <p className="text-gray-500 dark:text-gray-400">Failed to load system statistics.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* User Statistics by Role */}
            {systemStats.users && systemStats.users.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Users by Role</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {systemStats.users.map((userStat) => (
                    <div key={userStat.role} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-base sm:text-lg font-medium text-gray-900 dark:text-white capitalize">
                          {userStat.role}
                        </span>
                        <span className="text-xl sm:text-2xl font-bold text-[#0999B3] dark:text-[#0bb8d4]">
                          {userStat.count}
                        </span>
                      </div>
                      {userStat.role === 'organizer' && (
                        <div className="mt-3 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex justify-between">
                            <span>Approved:</span>
                            <span className="text-green-600 dark:text-green-400 font-medium">{userStat.approved_count || 0}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Pending:</span>
                            <span className="text-yellow-600 dark:text-yellow-400 font-medium">{userStat.pending_count || 0}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Platform Statistics */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Platform Statistics</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 sm:p-6 text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-red-600 dark:text-red-400 text-xl sm:text-2xl">⏳</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{systemStats.pendingOrganizers || 0}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Pending Organizers</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 sm:p-6 text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-green-600 dark:text-green-400 text-xl sm:text-2xl">🏆</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{systemStats.totalHackathons || 0}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Hackathons</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 sm:p-6 text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-blue-600 dark:text-blue-400 text-xl sm:text-2xl">👥</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{systemStats.totalTeams || 0}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Teams</p>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 sm:p-6 text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-purple-600 dark:text-purple-400 text-xl sm:text-2xl">💻</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{systemStats.totalProjects || 0}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Projects</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminDashboard>
  );
}
