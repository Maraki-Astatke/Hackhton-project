// src/pages/SponsorParticipants.jsx
import { useState, useEffect } from 'react';
import { sponsorAPI, userAPI, getImageUrl } from '../services/api';
import SponsorDashboard from '../components/dashboards/SponsorDashboard';
import SponsorTeamChat from '../components/SponsorTeamChat';
import React from 'react';
import { Link } from 'react-router-dom';

export default function SponsorParticipants() {
  const [participants, setParticipants] = useState([]);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('participants');
  const [selectedHackathon, setSelectedHackathon] = useState('');
  
  // Modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedParticipantProfile, setSelectedParticipantProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [profileImageError, setProfileImageError] = useState(false);
  const [showSponsorChat, setShowSponsorChat] = useState(null); // teamId when chat is open
  const [teamConnections, setTeamConnections] = useState({}); // Map of teamId -> hasApprovedConnection

  useEffect(() => {
    loadData();
  }, [activeTab, selectedHackathon]);

  useEffect(() => {
    if (activeTab === 'teams' && teams.length > 0) {
      checkTeamConnections();
    }
  }, [activeTab, teams]);

  const checkTeamConnections = async () => {
    try {
      const response = await sponsorAPI.getMyConnectionRequests({ status: 'approved' });
      const approvedRequests = response.data.requests || [];
      const connectionsMap = {};
      
      teams.forEach(team => {
        const hasConnection = approvedRequests.some(
          req => req.target_type === 'team' && req.target_id === team.id && req.status === 'approved'
        );
        connectionsMap[team.id] = hasConnection;
      });
      
      setTeamConnections(connectionsMap);
    } catch (error) {
      console.error('Failed to check team connections:', error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const params = selectedHackathon ? { hackathon_id: selectedHackathon } : {};

      if (activeTab === 'participants') {
        const response = await sponsorAPI.getParticipants(params);
        setParticipants(response.data.participants || []);
      } else if (activeTab === 'teams') {
        const response = await sponsorAPI.getTeams(params);
        setTeams(response.data.teams || []);
      } else if (activeTab === 'projects') {
        const response = await sponsorAPI.getSponsoredProjects(params);
        setProjects(response.data.projects || []);
      }
      setError(null);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewProfile = async (participantId) => {
    try {
      setProfileLoading(true);
      setProfileError(null);
      setProfileImageError(false);
      setShowProfileModal(true);
      
      const response = await userAPI.getProfile(participantId);
      setSelectedParticipantProfile(response.data.user);
    } catch (err) {
      console.error('Failed to load profile:', err);
      setProfileError(err.response?.data?.message || 'Failed to load profile');
      setSelectedParticipantProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  const closeProfileModal = () => {
    setShowProfileModal(false);
    setSelectedParticipantProfile(null);
    setProfileError(null);
    setProfileImageError(false);
  };

  return (
    <SponsorDashboard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Participants & Teams</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Connect with participants, teams, and projects from your sponsored hackathons</p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 border-b border-gray-200">
          {['participants', 'teams', 'projects'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-[#7C3AED] text-[#7C3AED]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-[#0999B3]/10 border border-[#0999B3]/30 rounded-lg p-4">
            <p className="text-[#0999B3]">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] border-t-transparent"></div>
          </div>
        ) : (
          <>
            {/* Participants Tab */}
            {activeTab === 'participants' && (
              <div>
                {participants.length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-3xl text-gray-400 dark:text-gray-500">👥</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No participants found</h3>
                    <p className="text-gray-500 dark:text-gray-400">Participants from your sponsored hackathons will appear here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {participants.map((participant, idx) => (
                      <div
                        key={`participant-${participant.id}-${participant.hackathon_id || idx}`}
                        className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center space-x-4 mb-4">
                          {participant.profile_picture_url ? (
                            <img
                              src={getImageUrl(participant.profile_picture_url)}
                              alt={participant.username}
                              className="w-16 h-16 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-[#7C3AED] rounded-full flex items-center justify-center text-white font-semibold">
                              {participant.username?.substring(0, 2).toUpperCase() || 'U'}
                            </div>
                          )}
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">{participant.username}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{participant.hackathon_name}</p>
                          </div>
                        </div>
                        {participant.bio && (
                          <p className="text-sm text-gray-600 dark:text-white mb-2 line-clamp-2">{participant.bio}</p>
                        )}
                        {participant.skills && participant.skills.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {participant.skills.slice(0, 3).map((skill, idx) => (
                              <span
                                key={`${participant.id}-skill-${idx}-${skill}`}
                                className="px-2 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] text-xs rounded-full"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                        <button
                          onClick={() => handleViewProfile(participant.id)}
                          className="block w-full bg-[#0999B3] text-white text-center py-2 px-4 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium"
                        >
                          View Profile
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Teams Tab */}
            {activeTab === 'teams' && (
              <div>
                {teams.length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-3xl text-gray-400 dark:text-gray-500">👥</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No teams found</h3>
                    <p className="text-gray-500 dark:text-gray-400">Teams from your sponsored hackathons will appear here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {teams.map((team, idx) => (
                      <div
                        key={`team-${team.id}-${team.hackathon_id || idx}`}
                        className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                      >
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{team.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-white mb-4 line-clamp-2">{team.description}</p>
                        <div className="space-y-2 text-sm text-gray-600 dark:text-white mb-4">
                          <div>Hackathon: {team.hackathon_name}</div>
                          <div>Members: {team.member_count} / {team.max_members}</div>
                        </div>
                        <div className="flex flex-col space-y-2">
                          <Link
                            to={`/teams/${team.id}`}
                            className="block w-full bg-[#0999B3] text-white text-center py-2 px-4 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium"
                          >
                            View Team
                          </Link>
                          {teamConnections[team.id] && (
                            <button
                              onClick={() => setShowSponsorChat(team.id)}
                              className="block w-full bg-[#0999B3] text-white text-center py-2 px-4 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium"
                            >
                              💬 Chat with Team
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Projects Tab */}
            {activeTab === 'projects' && (
              <div>
                {projects.length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-3xl text-gray-400 dark:text-gray-500">💻</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No sponsored projects found</h3>
                    <p className="text-gray-500 dark:text-gray-400">Projects you've sponsored will appear here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((project, idx) => (
                      <div
                        key={`project-${project.id}-${project.hackathon_id || idx}`}
                        className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                      >
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{project.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-white mb-4 line-clamp-2">{project.description}</p>
                        <div className="space-y-2 text-sm text-gray-600 dark:text-white mb-4">
                          <div>Hackathon: {project.hackathon_name}</div>
                          {project.team_name && <div>Team: {project.team_name}</div>}
                          <div>Sponsorship: ${parseFloat(project.sponsorship_amount || 0).toLocaleString()}</div>
                          <div>Status: {project.sponsorship_status}</div>
                        </div>
                        <Link
                          to={`/projects/${project.id}`}
                          className="block w-full bg-[#0999B3] text-white text-center py-2 px-4 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium"
                        >
                          View Project
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Participant Profile Modal */}
        {showProfileModal && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={closeProfileModal}
          >
            <div 
              className="bg-white dark:bg-gray-800 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Participant Profile</h2>
                  <button
                    onClick={closeProfileModal}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl leading-none"
                  >
                    ✕
                  </button>
                </div>

                {profileLoading ? (
                  <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] border-t-transparent"></div>
                  </div>
                ) : profileError ? (
                  <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/50 rounded-lg p-4">
                    <p className="text-[#0999B3] dark:text-[#0999B3]">{profileError}</p>
                  </div>
                ) : selectedParticipantProfile ? (
                  <div className="space-y-6">
                    {/* Profile Header */}
                    <div className="flex items-start space-x-6 pb-6 border-b border-gray-200 dark:border-gray-700">
                      {selectedParticipantProfile.profile_picture_url && !profileImageError ? (
                        <img
                          src={getImageUrl(selectedParticipantProfile.profile_picture_url)}
                          alt={selectedParticipantProfile.username}
                          className="w-24 h-24 rounded-full object-cover"
                          onError={() => setProfileImageError(true)}
                        />
                      ) : (
                        <div className="w-24 h-24 bg-[#7C3AED] rounded-full flex items-center justify-center text-white font-semibold text-2xl">
                          {selectedParticipantProfile.username?.substring(0, 2).toUpperCase() || 'U'}
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                          {selectedParticipantProfile.username}
                        </h3>
                        {selectedParticipantProfile.role && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 capitalize mb-2">
                            {selectedParticipantProfile.role}
                          </p>
                        )}
                        {selectedParticipantProfile.created_at && (
                          <p className="text-xs text-gray-400 dark:text-gray-500">
                            Member since {new Date(selectedParticipantProfile.created_at).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'long' 
                            })}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bio Section */}
                    {selectedParticipantProfile.bio && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">About</h4>
                        <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{selectedParticipantProfile.bio}</p>
                      </div>
                    )}

                    {/* Skills Section */}
                    {selectedParticipantProfile.skills && selectedParticipantProfile.skills.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Skills</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedParticipantProfile.skills.map((skill, idx) => (
                            <span
                              key={`${selectedParticipantProfile.id}-skill-${idx}-${skill}`}
                              className="px-3 py-1 bg-[#7C3AED]/10 dark:bg-[#7C3AED]/20 text-[#7C3AED] dark:text-[#7C3AED] text-sm rounded-full font-medium"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Additional Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                      {selectedParticipantProfile.email && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Email</h4>
                          <p className="text-gray-600 dark:text-gray-400">{selectedParticipantProfile.email}</p>
                        </div>
                      )}
                      {selectedParticipantProfile.profile_visibility && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Profile Visibility</h4>
                          <p className="text-gray-600 dark:text-gray-400 capitalize">{selectedParticipantProfile.profile_visibility}</p>
                        </div>
                      )}
                    </div>

                    {!selectedParticipantProfile.bio && 
                     (!selectedParticipantProfile.skills || selectedParticipantProfile.skills.length === 0) && (
                      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        <p>No additional profile information available.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                    <p>No profile data available.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sponsor-Team Chat Modal */}
        {showSponsorChat && (
          <SponsorTeamChat 
            teamId={showSponsorChat} 
            onClose={() => setShowSponsorChat(null)} 
          />
        )}
      </div>
    </SponsorDashboard>
  );
  
}

