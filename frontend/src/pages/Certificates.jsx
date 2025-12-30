// src/pages/Certificates.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { certificateAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function Certificates() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, winner, participation, achievement

  useEffect(() => {
    if (isAuthenticated) {
      loadCertificates();
    }
  }, [isAuthenticated]);

  const loadCertificates = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await certificateAPI.getMyCertificates();
      setCertificates(response.data.certificates || []);
    } catch (error) {
      console.error('Failed to load certificates:', error);
      setError(error.response?.data?.message || 'Failed to load certificates. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredCertificates = certificates.filter(cert => {
    if (filter === 'all') return true;
    return cert.certificate_type === filter;
  });

  const getCertificateIcon = (type) => {
    switch (type) {
      case 'winner':
        return '🏆';
      case 'achievement':
        return '⭐';
      case 'participation':
        return '✅';
      default:
        return '📜';
    }
  };

  const getCertificateBadgeColor = (type) => {
    switch (type) {
      case 'winner':
        return 'bg-yellow-100 text-yellow-800';
      case 'achievement':
        return 'bg-purple-100 text-purple-800';
      case 'participation':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Certificates</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                View and download your hackathon achievement certificates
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

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Filter Tabs */}
        {certificates.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
            <div className="flex space-x-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'all'
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                All ({certificates.length})
              </button>
              <button
                onClick={() => setFilter('winner')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'winner'
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Winners ({certificates.filter(c => c.certificate_type === 'winner').length})
              </button>
              <button
                onClick={() => setFilter('participation')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'participation'
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Participation ({certificates.filter(c => c.certificate_type === 'participation').length})
              </button>
              <button
                onClick={() => setFilter('achievement')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'achievement'
                    ? 'bg-[#0999B3] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Achievements ({certificates.filter(c => c.certificate_type === 'achievement').length})
              </button>
            </div>
          </div>
        )}

        {/* Certificates Grid */}
        {certificates.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400 dark:text-gray-500">📜</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Certificates Yet</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">
              Certificates will appear here once you complete hackathons and organizers issue them.
            </p>
            <Link
              to="/hackathons"
              className="inline-block bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#087692] transition-colors"
            >
              Browse Hackathons
            </Link>
          </div>
        ) : filteredCertificates.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-lg">No certificates found for this filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCertificates.map((certificate) => (
              <div
                key={certificate.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-md hover:shadow-lg transition-shadow overflow-hidden"
              >
                {/* Certificate Header */}
                <div className={`p-6 bg-gradient-to-r from-[#0999B3]/10 dark:from-[#0999B3]/20 to-blue-50 dark:to-blue-900/20 border-b border-gray-200 dark:border-gray-700`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-4xl">{getCertificateIcon(certificate.certificate_type)}</div>
                    {certificate.is_verified && (
                      <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium rounded">
                        ✓ Verified
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {certificate.hackathon_name}
                  </h3>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getCertificateBadgeColor(certificate.certificate_type)}`}>
                    {certificate.certificate_type.charAt(0).toUpperCase() + certificate.certificate_type.slice(1)}
                  </span>
                </div>

                {/* Certificate Body */}
                <div className="p-6">
                  {certificate.achievement_level && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Achievement</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {certificate.achievement_level}
                      </p>
                    </div>
                  )}

                  <div className="mb-4 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                    <div className="flex items-center">
                      <span className="font-medium mr-2">Issued:</span>
                      <span>{new Date(certificate.issued_at).toLocaleDateString()}</span>
                    </div>
                    {certificate.certificate_number && (
                      <div className="flex items-center">
                        <span className="font-medium mr-2">Certificate #:</span>
                        <span className="font-mono text-xs">{certificate.certificate_number}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2 mt-4">
                    <button
                      onClick={() => navigate(`/certificates/${certificate.id}/view`)}
                      className="flex-1 bg-[#0999B3] text-white text-center py-2 px-4 rounded-lg hover:bg-[#087692] transition-colors text-sm font-medium"
                    >
                      {certificate.certificate_url && 
                       certificate.certificate_url !== 'https://placeholder.certificate.url' &&
                       certificate.certificate_url !== '' ? 'View Certificate' : 'View Certificate'}
                    </button>
                    <button
                      onClick={() => {
                        if (certificate.certificate_number) {
                          navigator.clipboard.writeText(certificate.certificate_number);
                          alert('Certificate number copied to clipboard!');
                        }
                      }}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm"
                      title="Copy certificate number"
                    >
                      📋
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info Box */}
        {certificates.length > 0 && (
          <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-300 mb-2 flex items-center">
              <span className="mr-2">ℹ️</span>
              About Certificates
            </h3>
            <ul className="space-y-1 text-blue-800 dark:text-blue-300 text-sm">
              <li>• Certificates are issued by hackathon organizers after completion</li>
              <li>• Verified certificates can be shared on your portfolio or LinkedIn</li>
              <li>• Use the certificate number to verify authenticity</li>
              <li>• Download certificates to save them locally</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

