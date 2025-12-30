// src/pages/OrganizerCertificates.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { certificateAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function OrganizerCertificates() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [certificatesLoading, setCertificatesLoading] = useState(false);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [showCertificateDialog, setShowCertificateDialog] = useState(false);

  useEffect(() => {
    loadHackathons();
  }, []);

  useEffect(() => {
    if (selectedHackathon) {
      loadCertificates();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await hackathonAPI.getMyHackathons();
      setHackathons(response.data.hackathons || []);
      
      // Set first hackathon as selected by default
      if (response.data.hackathons && response.data.hackathons.length > 0) {
        setSelectedHackathon(response.data.hackathons[0].id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setError(error.response?.data?.message || 'Failed to load hackathons. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadCertificates = async () => {
    if (!selectedHackathon) return;

    try {
      setCertificatesLoading(true);
      setError('');
      const response = await certificateAPI.getHackathonCertificates(selectedHackathon);
      setCertificates(response.data.certificates || []);
    } catch (error) {
      console.error('Failed to load certificates:', error);
      setError(error.response?.data?.message || 'Failed to load certificates. Please try again.');
    } finally {
      setCertificatesLoading(false);
    }
  };

  const handleGenerateCertificates = () => {
    if (!selectedHackathon) {
      alert('Please select a hackathon first');
      return;
    }
    setShowCertificateDialog(true);
  };

  const handleCertificateDialogChoice = async (choice) => {
    setShowCertificateDialog(false);
    
    if (choice === 'cancel') {
      return; // User cancelled
    }

    try {
      setGenerating(true);
      setError('');
      
      let response;
      
      if (choice === 'participation') {
        // Generate participation certificates only (for all submitted projects, no evaluation needed)
        response = await certificateAPI.autoGenerateCertificates({
          hackathon_id: selectedHackathon,
          include_winners: false,
          include_achievements: false,
          achievement_threshold: 7.0,
          certificate_mode: 'participation'
        });
      } else if (choice === 'evaluated') {
        // Generate achievement certificates only (for evaluated projects with score ≥ 7.0)
        response = await certificateAPI.autoGenerateCertificates({
          hackathon_id: selectedHackathon,
          include_winners: false,
          include_achievements: true,
          achievement_threshold: 7.0,
          certificate_mode: 'achievement'
        });
      }

      const messageParts = [];
      if (response.data.participation_certificates > 0) {
        messageParts.push(`${response.data.participation_certificates} participation`);
      }
      if (response.data.achievement_certificates > 0) {
        messageParts.push(`${response.data.achievement_certificates} achievement`);
      }
      if (response.data.winner_certificates > 0) {
        messageParts.push(`${response.data.winner_certificates} winner`);
      }

      const successMessage = response.data.message || 
        `Successfully generated ${messageParts.join(', ')} certificate${messageParts.length > 1 ? 's' : ''}`;

      alert(successMessage);
      
      // Reload certificates to show newly generated ones
      await loadCertificates();
    } catch (error) {
      console.error('Failed to generate certificates:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to generate certificates. Please try again.';
      setError(errorMessage);
      alert('Failed to generate certificates: ' + errorMessage);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        </div>
      </div>
    );
  }

  const selectedHackathonData = hackathons.find(h => h.id === selectedHackathon);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Certificate Management</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                View and manage certificates for your hackathons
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

        {hackathons.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-gray-400">📜</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Hackathons Found</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">
              You need to create hackathons before you can manage certificates.
            </p>
            <Link
              to="/hackathons/create"
              className="inline-block bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#087692] transition-colors"
            >
              Create Hackathon
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hackathon Selector */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Select Hackathon
                </label>
                <button
                  onClick={handleGenerateCertificates}
                  disabled={generating || !selectedHackathon}
                  className="bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#087692] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                >
                  {generating ? 'Generating...' : 'Generate Certificates'}
                </button>
              </div>
              <select
                value={selectedHackathon || ''}
                onChange={(e) => setSelectedHackathon(parseInt(e.target.value))}
                className="w-full md:w-auto px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
              >
                {hackathons.map((hackathon) => (
                  <option key={hackathon.id} value={hackathon.id}>
                    {hackathon.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Hackathon Info */}
            {selectedHackathonData && (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  {selectedHackathonData.name}
                </h2>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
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
                  <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-gray-700 dark:text-gray-300 capitalize">
                    {selectedHackathonData.status}
                  </span>
                </div>
              </div>
            )}

            {/* Certificates List */}
            {certificatesLoading ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                </div>
              </div>
            ) : certificates.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400">📜</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">No Certificates Issued</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">
                  No certificates have been generated for this hackathon yet. Click "Generate Certificates" to create them.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-[#0999B3]/10 dark:from-[#0999B3]/20 to-blue-50 dark:to-gray-700/50">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Issued Certificates ({certificates.length})
                  </h3>
                </div>

                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {certificates.map((certificate) => (
                    <div
                      key={certificate.id}
                      className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center mb-2">
                            <span className="text-2xl mr-3">
                              {certificate.certificate_type === 'winner' ? '🏆' : 
                               certificate.certificate_type === 'achievement' ? '⭐' : '✅'}
                            </span>
                            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                              {certificate.participant_username}
                            </h4>
                            <span className={`ml-3 px-2 py-1 rounded text-xs font-semibold ${
                              certificate.certificate_type === 'winner' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300' :
                              certificate.certificate_type === 'achievement' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' :
                              'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                            }`}>
                              {certificate.certificate_type}
                            </span>
                          </div>
                          
                          {certificate.achievement_level && (
                            <p className="text-gray-600 dark:text-gray-400 mb-2">
                              <span className="font-medium">Achievement:</span> {certificate.achievement_level}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                            <span>
                              <span className="font-medium">Issued:</span> {new Date(certificate.issued_at).toLocaleDateString()}
                            </span>
                            {certificate.certificate_number && (
                              <span>
                                <span className="font-medium">Certificate #:</span> 
                                <span className="font-mono ml-1">{certificate.certificate_number}</span>
                              </span>
                            )}
                            {certificate.is_verified && (
                              <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                                ✓ Verified
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="ml-6">
                          <button
                            onClick={() => navigate(`/certificates/${certificate.id}/view`)}
                            className="bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#087692] transition-colors text-sm font-medium"
                          >
                            View Certificate
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stats */}
            {certificates.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {certificates.length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Total Certificates</div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {certificates.filter(c => c.certificate_type === 'participation').length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Participation Certificates</div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {certificates.filter(c => c.certificate_type === 'achievement').length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Achievement Certificates</div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {certificates.filter(c => c.certificate_type === 'winner').length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Winner Certificates</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Certificate Generation Dialog */}
        {showCertificateDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Generate Certificates
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Generate certificates for all participants with submitted projects.
              </p>
              
              <div className="space-y-3 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <div className="flex items-start">
                    <span className="text-2xl mr-3">✅</span>
                    <div>
                      <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">Participation Certificates</h4>
                      <p className="text-sm text-blue-800 dark:text-blue-400">
                        For all participants who submitted projects (no evaluation needed)
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                  <div className="flex items-start">
                    <span className="text-2xl mr-3">⭐</span>
                    <div>
                      <h4 className="font-semibold text-purple-900 dark:text-purple-300 mb-1">Achievement Certificates</h4>
                      <p className="text-sm text-purple-800 dark:text-purple-400">
                        For evaluated projects with score ≥ 7.0
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => handleCertificateDialogChoice('cancel')}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleCertificateDialogChoice('participation')}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Participation
                </button>
                <button
                  onClick={() => handleCertificateDialogChoice('evaluated')}
                  className="flex-1 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  Evaluated
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

