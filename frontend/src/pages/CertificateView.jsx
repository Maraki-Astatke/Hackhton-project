// src/pages/CertificateView.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { certificateAPI, default as API } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function CertificateView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCertificate();
  }, [id]);

  const loadCertificate = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await certificateAPI.getCertificateById(id);
      setCertificate(response.data.certificate || response.data);
    } catch (error) {
      console.error('Failed to load certificate:', error);
      setError(error.response?.data?.message || 'Failed to load certificate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please log in to download certificates');
        return;
      }

      // Use the API instance with blob response type
      const response = await API.get(
        `/certificates/${id}/download`,
        {
          responseType: 'blob',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      // Create blob from response
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${certificate.certificate_number || certificate.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download PDF:', error);
      // Try to extract error message from blob response if it's a JSON error
      if (error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const jsonError = JSON.parse(text);
          alert('Failed to download PDF: ' + (jsonError.message || 'Unknown error'));
        } catch {
          alert('Failed to download PDF. Please try again.');
        }
      } else {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to download PDF. Please try again.';
        alert('Failed to download PDF: ' + errorMessage);
      }
    }
  };

  const getCertificateTypeColor = (type) => {
    switch (type) {
      case 'winner':
        return 'from-yellow-400 to-orange-500';
      case 'achievement':
        return 'from-purple-400 to-indigo-600';
      case 'participation':
        return 'from-blue-400 to-cyan-600';
      default:
        return 'from-gray-400 to-gray-600';
    }
  };

  const getCertificateTypeLabel = (type) => {
    switch (type) {
      case 'winner':
        return 'Winner Certificate';
      case 'achievement':
        return 'Achievement Certificate';
      case 'participation':
        return 'Participation Certificate';
      default:
        return 'Certificate';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0999B3] mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading certificate...</p>
        </div>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-32 h-32 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-6xl text-gray-400">❌</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Certificate Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">{error || 'The certificate you are looking for does not exist.'}</p>
          <Link 
            to="/certificates" 
            className="bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#087692] font-medium inline-block"
          >
            Back to Certificates
          </Link>
        </div>
      </div>
    );
  }

  const issueDate = new Date(certificate.issued_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <Link 
            to="/certificates" 
            className="text-[#0999B3] hover:text-[#087692] font-medium flex items-center"
          >
            ← Back to Certificates
          </Link>
          <div className="flex space-x-3">
            {certificate.certificate_url && 
             certificate.certificate_url !== 'https://placeholder.certificate.url' &&
             certificate.certificate_url !== '' && (
              <button
                onClick={handleDownloadPDF}
                className="bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#087692] transition-colors font-medium"
              >
                Download PDF
              </button>
            )}
          </div>
        </div>

        {/* Certificate Template */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
          {/* Certificate */}
          <div className={`bg-gradient-to-br ${getCertificateTypeColor(certificate.certificate_type)} p-1`}>
            <div className="bg-white dark:bg-gray-800 p-12 md:p-16">
              {/* Decorative Border */}
              <div className="border-4 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 md:p-12">
                
                {/* Header */}
                <div className="text-center mb-8">
                  <div className="text-6xl md:text-7xl mb-4">
                    {certificate.certificate_type === 'winner' ? '🏆' : 
                     certificate.certificate_type === 'achievement' ? '⭐' : '✅'}
                  </div>
                  <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-2">
                    CERTIFICATE
                  </h1>
                  <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-400 font-semibold">
                    {getCertificateTypeLabel(certificate.certificate_type).toUpperCase()}
                  </p>
                </div>

                {/* Main Content */}
                <div className="text-center mb-8">
                  <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300 mb-6">
                    This is to certify that
                  </p>
                  
                  <div className="mb-6">
                    <h2 className="text-3xl md:text-4xl font-bold text-[#0999B3] dark:text-cyan-400 mb-2">
                      {certificate.participant_username || user?.username || 'Participant'}
                    </h2>
                    {certificate.achievement_level && (
                      <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-400 font-semibold">
                        {certificate.achievement_level}
                      </p>
                    )}
                  </div>

                  <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300 mb-4">
                    has successfully participated in
                  </p>
                  
                  <h3 className="text-2xl md:text-3xl font-bold text-[#0999B3] dark:text-cyan-400 mb-8">
                    {certificate.hackathon_name || 'Hackathon'}
                  </h3>
                </div>

                {/* Footer */}
                <div className="border-t-2 border-gray-300 dark:border-gray-600 pt-8 mt-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center text-sm text-gray-600 dark:text-gray-400">
                    <div>
                      <p className="font-semibold mb-1">Certificate Number</p>
                      <p className="font-mono text-xs break-all">{certificate.certificate_number}</p>
                    </div>
                    <div>
                      <p className="font-semibold mb-1">Issue Date</p>
                      <p>{issueDate}</p>
                    </div>
                    <div>
                      <p className="font-semibold mb-1">Status</p>
                      <p className={certificate.is_verified ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}>
                        {certificate.is_verified ? '✓ Verified' : 'Pending Verification'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Verification Badge */}
                {certificate.is_verified && (
                  <div className="mt-8 text-center">
                    <div className="inline-flex items-center bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-4 py-2 rounded-full">
                      <span className="mr-2">✓</span>
                      <span className="font-semibold">Verified Certificate</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Certificate Info */}
          <div className="p-6 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
            <div className="max-w-2xl mx-auto">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Certificate Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-600 dark:text-gray-400">Type:</span>
                  <span className="ml-2 text-gray-900 dark:text-white capitalize">{certificate.certificate_type}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-600 dark:text-gray-400">Hackathon:</span>
                  <span className="ml-2 text-gray-900 dark:text-white">{certificate.hackathon_name}</span>
                </div>
                {certificate.achievement_level && (
                  <div>
                    <span className="font-medium text-gray-600 dark:text-gray-400">Achievement:</span>
                    <span className="ml-2 text-gray-900 dark:text-white">{certificate.achievement_level}</span>
                  </div>
                )}
                <div>
                  <span className="font-medium text-gray-600 dark:text-gray-400">Issued By:</span>
                  <span className="ml-2 text-gray-900 dark:text-white">Hackathon Organizer</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

