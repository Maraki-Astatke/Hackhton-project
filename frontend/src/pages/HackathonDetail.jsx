// src/pages/HackathonDetail.jsx
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { hackathonAPI, judgingAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function HackathonDetail() {
  const { id } = useParams();
  const { user, isAuthenticated, isOrganizer, isSponsor, isJudge } = useAuth();
  const navigate = useNavigate();
  const [hackathon, setHackathon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isRegistered, setIsRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [resultsModalOpen, setResultsModalOpen] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState('');
  const [hackathonResults, setHackathonResults] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadHackathon();
    if (isAuthenticated) {
      checkRegistrationStatus();
    }
  }, [id, isAuthenticated]);

  const loadHackathon = async () => {
    try {
      const response = await hackathonAPI.getById(id);
      setHackathon(response.data.hackathon);
    } catch (error) {
      console.error('Failed to load hackathon:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkRegistrationStatus = async () => {
    try {
      const response = await hackathonAPI.getMyRegistrations();
      const registrations = response.data.registrations || [];
      setIsRegistered(registrations.some(reg => reg.hackathon_id === parseInt(id)));
    } catch (error) {
      console.error('Failed to check registration status:', error);
    }
  };

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setRegistering(true);

    try {
      const response = await hackathonAPI.register({ hackathon_id: parseInt(id) });
      alert(response.data.message || 'Successfully registered for the hackathon!');
      setIsRegistered(true);
    } catch (error) {
      console.error('Failed to register:', error);
      alert('Failed to register: ' + (error.response?.data?.message || error.message));
    } finally {
      setRegistering(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm('Are you sure you want to publish this hackathon? Once published, participants will be able to register.')) {
      return;
    }

    setPublishing(true);
    try {
      const response = await hackathonAPI.publish(id);
      alert(response.data.message || 'Hackathon published successfully!');
      await loadHackathon(); // Reload to update status
    } catch (error) {
      console.error('Failed to publish hackathon:', error);
      alert('Failed to publish: ' + (error.response?.data?.message || error.message));
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!window.confirm('Are you sure you want to unpublish this hackathon? It will no longer be visible for registration.')) {
      return;
    }

    setUnpublishing(true);
    try {
      const response = await hackathonAPI.unpublish(id);
      alert(response.data.message || 'Hackathon unpublished successfully!');
      await loadHackathon(); // Reload to update status
    } catch (error) {
      console.error('Failed to unpublish hackathon:', error);
      alert('Failed to unpublish: ' + (error.response?.data?.message || error.message));
    } finally {
      setUnpublishing(false);
    }
  };

  const getShareUrl = () => {
    return `${window.location.origin}/hackathons/${id}`;
  };

  const getShareText = () => {
    return `Check out this hackathon: ${hackathon.name}${hackathon.description ? ` - ${hackathon.description.substring(0, 100)}...` : ''}`;
  };

  const handleShare = async () => {
    const shareData = {
      title: hackathon.name,
      text: getShareText(),
      url: getShareUrl(),
    };

    // Try Web Share API first (works on mobile and some desktop browsers)
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        // User cancelled or error occurred, fall back to modal
        if (error.name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
      }
    }

    // Fall back to share modal
    setShareModalOpen(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
      alert('Failed to copy link. Please try again.');
    }
  };

  const shareOnTwitter = () => {
    const text = encodeURIComponent(getShareText());
    const url = encodeURIComponent(getShareUrl());
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'width=550,height=420');
  };

  const shareOnFacebook = () => {
    const url = encodeURIComponent(getShareUrl());
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank', 'width=550,height=420');
  };

  const shareOnLinkedIn = () => {
    const url = encodeURIComponent(getShareUrl());
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank', 'width=550,height=420');
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent(`Check out this hackathon: ${hackathon.name}`);
    const body = encodeURIComponent(`${getShareText()}\n\n${getShareUrl()}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const shareViaWhatsApp = () => {
    const text = encodeURIComponent(`${getShareText()} ${getShareUrl()}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0999B3]"></div>
      </div>
    );
  }

  if (!hackathon) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Hackathon Not Found</h1>
          <Link to="/hackathons" className="text-[#0999B3] hover:text-[#08819A]">
            ← Back to Hackathons
          </Link>
        </div>
      </div>
    );
  }

  const isRegistrationOpen = hackathon.status === 'published';
    const isOngoing = hackathon.status === 'ongoing';
    const isCompleted = hackathon.status === 'completed';
    const isOwner = isOrganizer && user?.id === hackathon.organizer_id;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div>
          {/* Main Content */}
          <div>
        
        {/* Back Navigation */}
        <div className="mb-6 lg:col-span-4">
          <Link to="/hackathons" className="text-[#0999B3] hover:text-[#08819A] font-medium">
            ← Back to Hackathons
          </Link>
        </div>

        {/* Header Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden mb-8">
          <div className="p-8">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    hackathon.status === 'published' ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' :
                    hackathon.status === 'ongoing' ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' :
                    hackathon.status === 'completed' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                    'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                  }`}>
                    {hackathon.status?.toUpperCase()}
                  </span>
                  {hackathon.theme && (
                    <span className="inline-flex items-center px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 rounded-full text-sm font-medium">
                      {hackathon.theme}
                    </span>
                  )}
                </div>
                
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">{hackathon.name}</h1>
                <p className="text-gray-600 dark:text-gray-300 text-lg mb-6">{hackathon.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                  <div className="flex items-center">
                    <div className="p-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg mr-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4]">📅</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Starts</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{new Date(hackathon.start_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <div className="p-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg mr-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4]">🏁</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Ends</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{new Date(hackathon.end_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg mr-3">
                      <span className="text-purple-600 dark:text-purple-300">📍</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Location</p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {hackathon.location_type === 'virtual' ? 'Virtual' : 
                         hackathon.location_type === 'physical' ? hackathon.location : 
                         `${hackathon.location} (Hybrid)`}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg mr-3">
                      <span className="text-orange-600 dark:text-orange-300">👤</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Organizer</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{hackathon.organizer_username}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="lg:w-64 flex flex-col space-y-3">
                {/* Organizer Actions */}
                {isOwner && (
                  <>
                    {hackathon.status === 'draft' && (
                      <button
                        onClick={handlePublish}
                        disabled={publishing}
                        className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#08819A] font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {publishing ? 'Publishing...' : '📢 Publish Hackathon'}
                      </button>
                    )}
                    {hackathon.status === 'published' && (
                      <button
                        onClick={handleUnpublish}
                        disabled={unpublishing}
                        className="w-full bg-yellow-600 dark:bg-yellow-600 text-white py-3 px-6 rounded-lg hover:bg-yellow-700 dark:hover:bg-yellow-700 font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {unpublishing ? 'Unpublishing...' : '📝 Unpublish Hackathon'}
                      </button>
                    )}
                  </>
                )}
                
                {/* Participant Actions */}
                {!isOwner && !isOrganizer && !isSponsor && !isJudge && isRegistrationOpen && (
                  isRegistered ? (
                    <button 
                      disabled
                      className="w-full bg-gray-400 dark:bg-gray-600 text-white py-3 px-6 rounded-lg cursor-not-allowed font-semibold text-lg"
                    >
                      Registered ✓
                    </button>
                  ) : (
                    <button 
                      onClick={handleRegister}
                      disabled={registering}
                      className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#08819A] font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {registering ? 'Registering...' : 'Register Now'}
                    </button>
                  )
                )}
                {!isOwner && !isOrganizer && !isSponsor && !isJudge && isOngoing && (
                  <button className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#08819A] font-semibold text-lg">
                    Join Event
                  </button>
                )}
                {!isOwner && !isOrganizer && !isSponsor && !isJudge && isCompleted && (
                  <button
                    onClick={async () => {
                      setResultsModalOpen(true);
                      if (hackathonResults.length === 0) {
                        await fetchResults();
                      }
                    }}
                    className="w-full bg-gray-600 dark:bg-gray-600 text-white py-3 px-6 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-700 font-semibold text-lg"
                  >
                    View Results
                  </button>
                )}
                <button 
                  onClick={handleShare}
                  className="w-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-3 px-6 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 font-semibold"
                >
                  Share Event
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-8">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex -mb-px">
              {['overview', 'rules', 'schedule', 'prizes', 'projects'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-6 text-sm font-medium border-b-2 ${
                    activeTab === tab
                      ? 'border-[#0999B3] text-[#0999B3] dark:text-[#0bb8d4] dark:border-[#0bb8d4]'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {activeTab === 'overview' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">About This Hackathon</h3>
                <div className="prose max-w-none">
                  <p className="text-gray-700 dark:text-gray-300 mb-6">{hackathon.description}</p>
                  
                  {hackathon.rules && (
                    <div className="mb-6">
                      <h4 className="font-semibold mb-2 text-gray-900 dark:text-white">Important Rules:</h4>
                      <p className="text-gray-700 dark:text-gray-300">{hackathon.rules}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'rules' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Rules & Guidelines</h3>
                {hackathon.rules ? (
                  <div className="prose max-w-none">
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">{hackathon.rules}</p>
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">No specific rules provided for this hackathon.</p>
                )}
              </div>
            )}

            {activeTab === 'schedule' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Event Schedule</h3>
                <div className="space-y-4">
                  <div className="flex items-center p-4 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                    <div className="w-12 h-12 bg-[#0999B3]/20 dark:bg-[#0999B3]/30 rounded-full flex items-center justify-center mr-4">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4] font-semibold">📅</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">Registration Deadline</p>
                      <p className="text-gray-600 dark:text-gray-400">
                        {new Date(hackathon.registration_deadline).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center p-4 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                    <div className="w-12 h-12 bg-[#0999B3]/20 dark:bg-[#0999B3]/30 rounded-full flex items-center justify-center mr-4">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4] font-semibold">🚀</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">Hackathon Starts</p>
                      <p className="text-gray-600 dark:text-gray-400">
                        {new Date(hackathon.start_date).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mr-4">
                      <span className="text-purple-600 dark:text-purple-300 font-semibold">🏁</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">Hackathon Ends</p>
                      <p className="text-gray-600 dark:text-gray-400">
                        {new Date(hackathon.end_date).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'prizes' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Prizes & Rewards</h3>
                <p className="text-gray-500 dark:text-gray-400">Prize information will be announced soon.</p>
              </div>
            )}

            {activeTab === 'projects' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Submitted Projects</h3>
                {isCompleted ? (
                  <p className="text-gray-700 dark:text-gray-300">Browse the amazing projects built during this hackathon!</p>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">
                    Projects will be visible once the hackathon begins.
                    {isRegistrationOpen && " Register now to participate!"}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Call to Action */}
        {isRegistrationOpen && !isOrganizer && !isSponsor && !isJudge && (
          <div className="bg-[#0999B3] dark:bg-[#0999B3] rounded-lg shadow-md p-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Ready to Join?</h2>
            <p className="text-white/90 dark:text-white/80 mb-6 text-lg">
              Don't miss this amazing opportunity to build, learn, and connect with other developers!
            </p>
            {isRegistered ? (
              <button 
                disabled
                className="bg-gray-300 dark:bg-gray-600 text-gray-600 dark:text-gray-200 py-3 px-8 rounded-lg cursor-not-allowed font-semibold text-lg"
              >
                Already Registered ✓
              </button>
            ) : (
              <button 
                onClick={handleRegister}
                disabled={registering}
                className="bg-white dark:bg-gray-800 text-[#0999B3] dark:text-[#0bb8d4] py-3 px-8 rounded-lg hover:bg-[#0999B3]/10 dark:hover:bg-[#0999B3]/20 font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {registering ? 'Registering...' : 'Register for Hackathon'}
              </button>
            )}
          </div>
        )}
      </div>
      {resultsModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">Hackathon Results</h3>
                <button
                  onClick={() => {
                    setResultsModalOpen(false);
                    setResultsError('');
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                >
                  ✕
                </button>
              </div>

              {resultsLoading ? (
                <div className="py-12 text-center text-gray-500 dark:text-gray-400">Loading results...</div>
              ) : resultsError ? (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded">
                  {resultsError}
                </div>
              ) : hackathonResults.length === 0 ? (
                <div className="py-12 text-center text-gray-500 dark:text-gray-400">
                  No completed evaluations yet. Results will appear once judges finish scoring.
                </div>
              ) : (
                <div className="space-y-4">
                  {hackathonResults.map((result, index) => (
                    <div key={result.project_id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 flex flex-col md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex items-center space-x-3">
                          <span className="text-lg font-semibold text-gray-900 dark:text-white">
                            #{index + 1} · {result.project_title}
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Team: {result.team_name}</span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 text-sm mt-2 line-clamp-2">{result.description}</p>
                        {result.tech_stack && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {result.tech_stack.slice(0, 5).map((tech, i) => (
                              <span key={i} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                {tech.technology}
                              </span>
                            ))}
                            {result.tech_stack.length > 5 && (
                              <span className="text-xs text-gray-500 dark:text-gray-400">+{result.tech_stack.length - 5} more</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 md:mt-0 text-right">
                        <div className="text-3xl font-bold text-[#0999B3] dark:text-[#0bb8d4]">
                          {result.average_score ? result.average_score.toFixed(1) : '—'}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {result.evaluation_count} evaluation{result.evaluation_count === 1 ? '' : 's'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">Share Hackathon</h3>
                <button
                  onClick={() => {
                    setShareModalOpen(false);
                    setCopied(false);
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-2xl leading-none"
                >
                  ✕
                </button>
              </div>

              <div className="mb-4">
                <p className="text-gray-600 dark:text-gray-300 mb-2">Share this hackathon with others:</p>
                <div className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-3 mb-4">
                  <p className="font-semibold text-gray-900 dark:text-white text-sm mb-1">{hackathon.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 break-all">{getShareUrl()}</p>
                </div>
              </div>

              <div className="space-y-3">
                {/* Copy Link */}
                <button
                  onClick={handleCopyLink}
                  className="w-full flex items-center justify-center space-x-2 bg-[#0999B3] text-white py-3 px-4 rounded-lg hover:bg-[#08819A] font-semibold transition-colors"
                >
                  {copied ? (
                    <>
                      <span>✓</span>
                      <span>Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <span>📋</span>
                      <span>Copy Link</span>
                    </>
                  )}
                </button>

                {/* Social Media Options */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={shareOnTwitter}
                    className="flex items-center justify-center space-x-2 bg-[#1DA1F2] text-white py-2 px-4 rounded-lg hover:bg-[#1a8cd8] font-medium transition-colors"
                  >
                    <span>🐦</span>
                    <span>Twitter</span>
                  </button>

                  <button
                    onClick={shareOnFacebook}
                    className="flex items-center justify-center space-x-2 bg-[#1877F2] text-white py-2 px-4 rounded-lg hover:bg-[#166fe5] font-medium transition-colors"
                  >
                    <span>📘</span>
                    <span>Facebook</span>
                  </button>

                  <button
                    onClick={shareOnLinkedIn}
                    className="flex items-center justify-center space-x-2 bg-[#0077B5] text-white py-2 px-4 rounded-lg hover:bg-[#006399] font-medium transition-colors"
                  >
                    <span>💼</span>
                    <span>LinkedIn</span>
                  </button>

                  <button
                    onClick={shareViaWhatsApp}
                    className="flex items-center justify-center space-x-2 bg-[#25D366] text-white py-2 px-4 rounded-lg hover:bg-[#20ba5a] font-medium transition-colors"
                  >
                    <span>💬</span>
                    <span>WhatsApp</span>
                  </button>
                </div>

                {/* Email */}
                <button
                  onClick={shareViaEmail}
                  className="w-full flex items-center justify-center space-x-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-colors"
                >
                  <span>✉️</span>
                  <span>Share via Email</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );

  async function fetchResults() {
    try {
      setResultsLoading(true);
      setResultsError('');
      const response = await judgingAPI.getHackathonResults({ hackathon_id: id });
      setHackathonResults(response.data.results || []);
    } catch (error) {
      console.error('Failed to load results:', error);
      setResultsError(error.response?.data?.message || 'Failed to load results');
    } finally {
      setResultsLoading(false);
    }
  }
}