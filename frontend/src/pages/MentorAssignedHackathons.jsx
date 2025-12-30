// src/pages/MentorAssignedHackathons.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mentorAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function MentorAssignedHackathons() {
  const { isMentor } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isMentor) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isMentor, navigate]);

  const loadHackathons = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await mentorAPI.getMyHackathons();
      const hackathonsData = response.data.hackathons || [];
      setHackathons(hackathonsData);
    } catch (error) {
      console.error('Failed to load assigned hackathons:', error);
      setError(error.response?.data?.message || 'Failed to load assigned hackathons. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'TBD';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'draft': { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-800 dark:text-gray-200', label: 'Draft' },
      'published': { bg: 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30', text: 'text-[#0999B3] dark:text-[#0999B3]', label: 'Published' },
      'ongoing': { bg: 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30', text: 'text-[#0999B3] dark:text-[#0999B3]', label: 'Ongoing' },
      'completed': { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-800 dark:text-gray-200', label: 'Completed' }
    };
    const config = statusConfig[status] || statusConfig['draft'];
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">My Assigned Hackathons</h1>
          <p className="text-gray-600 dark:text-gray-400">
            View all hackathons you've been assigned to mentor
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}

        {/* Hackathons List */}
        {hackathons.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Hackathons Assigned</h3>
            <p className="text-gray-600 dark:text-gray-400">
              You haven't been assigned to any hackathons yet. Check back later!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hackathons.map((hackathon) => (
              <Link
                key={hackathon.hackathon_id}
                to={`/hackathons/${hackathon.hackathon_id}`}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
              >
                {/* Status Badge */}
                <div className={`px-4 py-2 text-xs font-semibold ${
                  hackathon.status === 'published' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                  hackathon.status === 'ongoing' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                  hackathon.status === 'completed' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                  'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                }`}>
                  {hackathon.status?.toUpperCase() || 'DRAFT'}
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    {hackathon.hackathon_name}
                  </h3>
                  
                  {hackathon.description && (
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-3">
                      {hackathon.description}
                    </p>
                  )}

                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {hackathon.start_date && hackathon.end_date && (
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formatDate(hackathon.start_date)} - {formatDate(hackathon.end_date)}</span>
                      </div>
                    )}

                    {hackathon.location && (
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{hackathon.location_type === 'online' ? 'Online' : hackathon.location}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                      <svg className="w-4 h-4 text-[#0999B3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className="font-medium text-[#0999B3] dark:text-[#0999B3]">
                        {hackathon.assigned_teams_count || 0} team{hackathon.assigned_teams_count !== 1 ? 's' : ''} assigned
                      </span>
                    </div>

                    {hackathon.assigned_at && (
                      <div className="text-xs text-gray-500 dark:text-gray-500">
                        Assigned on {formatDate(hackathon.assigned_at)}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <span className="text-[#0999B3] dark:text-[#0999B3] font-medium text-sm hover:underline">
                      View Details →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


