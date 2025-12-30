// src/pages/TeamDetail.jsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teamAPI, projectAPI, sponsorAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import TeamManagement from './TeamManagement';
import TeamChat from '../components/TeamChat';
import SponsorTeamChat from '../components/SponsorTeamChat';
import RequestConnectionModal from '../components/RequestConnectionModal';
import ConnectionRequests from '../components/ConnectionRequests';
import React from 'react';

export default function TeamDetail() {
  const { id } = useParams();
  const { user, isOrganizer, isSponsor, loading: authLoading } = useAuth();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [joinRequestMessage, setJoinRequestMessage] = useState('');
  const [isMember, setIsMember] = useState(false);
  const [isTeamLead, setIsTeamLead] = useState(false);
  const [joining, setJoining] = useState(false);
  const [showManagement, setShowManagement] = useState(false);
  const [teamProject, setTeamProject] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    repo_link: '',
    demo_video_link: '',
    tech_stack: ''
  });
  const [projectSubmitting, setProjectSubmitting] = useState(false);
  const [projectError, setProjectError] = useState('');
  const [projectEditModalOpen, setProjectEditModalOpen] = useState(false);
  const [projectEditForm, setProjectEditForm] = useState({
    title: '',
    description: '',
    repo_link: '',
    demo_video_link: ''
  });
  const [projectUpdating, setProjectUpdating] = useState(false);
  const [projectEditError, setProjectEditError] = useState('');
  const [teamResources, setTeamResources] = useState([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showSponsorChat, setShowSponsorChat] = useState(false);
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [connectionRequestStatus, setConnectionRequestStatus] = useState(null); // 'pending', 'approved', 'none'
  const [hasApprovedConnection, setHasApprovedConnection] = useState(false);

  // Load team data when team ID changes
  useEffect(() => {
    loadTeamData();
    // Restore chat state from localStorage when team ID changes
    if (id) {
      const savedChat = localStorage.getItem(`teamChat_${id}`);
      if (savedChat === 'true') {
        setShowChat(true);
      }
    }
  }, [id]);

  // Check connection request status for sponsors
  useEffect(() => {
    if (isSponsor && id) {
      checkConnectionRequestStatus();
    }
  }, [isSponsor, id]);

  const checkConnectionRequestStatus = async () => {
    try {
      const response = await sponsorAPI.getMyConnectionRequests();
      const pendingRequest = response.data.requests?.find(
        req => req.target_type === 'team' && req.target_id === parseInt(id) && req.status === 'pending'
      );
      const approvedRequest = response.data.requests?.find(
        req => req.target_type === 'team' && req.target_id === parseInt(id) && req.status === 'approved'
      );
      setConnectionRequestStatus(pendingRequest ? 'pending' : approvedRequest ? 'approved' : 'none');
      setHasApprovedConnection(!!approvedRequest);
    } catch (error) {
      console.error('Failed to check connection request status:', error);
    }
  };

  // Check if team member/sponsor has approved connection
  useEffect(() => {
    // Early return if we don't have required data
    if (!id || !user) {
      setHasApprovedConnection(false);
      return;
    }

    // Only check if we have all required data and user is confirmed to be a member
    if (isSponsor) {
      checkHasApprovedConnection();
      return;
    }

    // For team members, verify membership before making any API calls
    // Wait until team data is fully loaded
    if (!team || !team.members || team.members.length === 0) {
      setHasApprovedConnection(false);
      return;
    }

    // If isMember is false, definitely don't make API call
    if (!isMember) {
      setHasApprovedConnection(false);
      return;
    }

    // Verify user is actually in the team members list
    const userMember = team.members.find(member => member.user_id === user.id);
    if (!userMember || userMember.user_id !== user.id) {
      // User is not actually a member, set to false without API call
      setHasApprovedConnection(false);
      return;
    }

    // User is confirmed to be a member, proceed with check
    checkHasApprovedConnection();
  }, [isMember, isSponsor, id, team, user]);

  const checkHasApprovedConnection = async () => {
    // Early return if user is not a sponsor and not confirmed to be a member
    if (!isSponsor && (!isMember || !team || !team.members || !user || !id)) {
      setHasApprovedConnection(false);
      return;
    }

    // For non-sponsors, verify user is actually in the team members list
    if (!isSponsor) {
      const userMember = team.members.find(member => member.user_id === user.id);
      if (!userMember || userMember.user_id !== user.id) {
        // User is not actually a member, skip the API call
        setHasApprovedConnection(false);
        return;
      }
    }

    try {
      if (isSponsor) {
        const response = await sponsorAPI.getMyConnectionRequests({ status: 'approved' });
        const approved = response.data.requests?.find(
          req => req.target_type === 'team' && req.target_id === parseInt(id) && req.status === 'approved'
        );
        setHasApprovedConnection(!!approved);
      } else {
        // For team members, check if there are any approved sponsors
        // Only make API call if user is confirmed to be a member
        try {
          const response = await teamAPI.getConnectionRequests(id);
          const approved = response.data.requests?.some(req => req.status === 'approved');
          setHasApprovedConnection(approved);
        } catch (apiError) {
          // If 403, user is not a member - silently handle it
          if (apiError.response?.status === 403) {
            setHasApprovedConnection(false);
            // Don't log 403 errors - they're expected for non-members
          } else {
            // Only log non-403 errors
            console.error('Failed to check approved connection:', apiError);
            setHasApprovedConnection(false);
          }
        }
      }
    } catch (error) {
      // Silently handle 403 errors
      if (error.response?.status === 403) {
        setHasApprovedConnection(false);
      } else {
        // Only log non-403 errors
        console.error('Failed to check approved connection:', error);
        setHasApprovedConnection(false);
      }
    }
  };

  // Re-check membership when user becomes available (after auth loads)
  // This handles the case where team data loads before user is available
  useEffect(() => {
    if (!authLoading && team && team.members) {
      if (user) {
        // Re-check membership status with the now-available user
        const userMember = team.members.find(member => member.user_id === user.id);
        const memberStatus = !!userMember;
        const leadStatus = userMember?.role === 'lead';
        setIsMember(memberStatus);
        setIsTeamLead(leadStatus);
        
        // If user is not a member and is on the requests tab, switch to overview
        if (!memberStatus && activeTab === 'requests') {
          setActiveTab('overview');
        }
        
        // Restore management state only if user is team lead
        if (leadStatus && id) {
          const savedManagement = localStorage.getItem(`teamManagement_${id}`);
          if (savedManagement === 'true') {
            setShowManagement(true);
          } else {
            setShowManagement(false);
          }
        } else {
          setShowManagement(false);
        }
      } else {
        // User is not logged in, clear member status
        setIsMember(false);
        setIsTeamLead(false);
        setShowManagement(false);
        // Reset tab if on requests
        if (activeTab === 'requests') {
          setActiveTab('overview');
        }
      }
    }
  }, [user, authLoading, team, id, activeTab]);

  // Persist showChat state to localStorage
  useEffect(() => {
    if (id) {
      if (showChat) {
        localStorage.setItem(`teamChat_${id}`, 'true');
      } else {
        localStorage.removeItem(`teamChat_${id}`);
      }
    }
  }, [showChat, id]);

  // Persist showManagement state to localStorage
  useEffect(() => {
    if (id) {
      if (showManagement) {
        localStorage.setItem(`teamManagement_${id}`, 'true');
      } else {
        localStorage.removeItem(`teamManagement_${id}`);
      }
    }
  }, [showManagement, id]);

  useEffect(() => {
    if (isMember && id) {
      loadTeamResources();
    }
  }, [isMember, id]);

  const loadTeamData = async () => {
    setLoading(true);
    setTeamProject(null);
    try {
      const response = await teamAPI.getById(id);
      console.log('Team detail API response:', response.data);
      const teamData = response.data.team;
      setTeam(teamData);
      
      // Check if current user is a member and if they're the team lead
      if (user && teamData.members) {
        const userMember = teamData.members.find(member => member.user_id === user.id);
        const memberStatus = !!userMember;
        const leadStatus = userMember?.role === 'lead';
        setIsMember(memberStatus);
        setIsTeamLead(leadStatus);
        
        // Restore management state only if user is team lead
        if (leadStatus && id) {
          const savedManagement = localStorage.getItem(`teamManagement_${id}`);
          if (savedManagement === 'true') {
            setShowManagement(true);
          }
        } else {
          // Clear management state if user is not team lead
          setShowManagement(false);
        }
      } else {
        setIsMember(false);
        setIsTeamLead(false);
        setShowManagement(false);
      }

      if (teamData?.hackathon_id) {
        await fetchTeamProject(teamData);
      } else {
        setTeamProject(null);
      }
    } catch (error) {
      console.error('Failed to load team:', error);
      setTeam(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamProject = async (teamData) => {
    try {
      const response = await projectAPI.getAll({ hackathon_id: teamData.hackathon_id, limit: 100 });
      const hackathonProjects = response.data.projects || [];
      const project = hackathonProjects.find(proj => proj.team_id === teamData.id);
      if (project) {
        setTeamProject(project);
      } else {
        setTeamProject(null);
      }
    } catch (error) {
      console.error('Failed to load team project:', error);
      setTeamProject(null);
    }
  };

  const loadTeamResources = async () => {
    try {
      setResourcesLoading(true);
      const response = await teamAPI.getTeamResources(id);
      setTeamResources(response.data.resources || []);
    } catch (error) {
      console.error('Failed to load team resources:', error);
      setTeamResources([]);
    } finally {
      setResourcesLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getFileUrl = (filePath) => {
    return `http://localhost:3004${filePath}`;
  };

  const handleJoinTeam = async () => {
    if (!team.is_open) {
      alert('This team is closed. Please request to join instead.');
      return;
    }

    if (team.member_count >= team.max_size) {
      alert('Team has reached maximum size.');
      return;
    }

    setJoining(true);
    try {
      const response = await teamAPI.joinTeam(id);
      alert(response.data.message || 'Successfully joined the team!');
      // Reload team data to update member status
      await loadTeamData();
    } catch (error) {
      console.error('Failed to join team:', error);
      alert('Failed to join team: ' + (error.response?.data?.message || error.message));
    } finally {
      setJoining(false);
    }
  };

  const handleJoinRequest = async () => {
    if (!joinRequestMessage.trim()) {
      alert('Please add a message to your join request');
      return;
    }

    try {
      const response = await teamAPI.requestToJoin(id, { message: joinRequestMessage });
      alert(response.data.message || 'Join request sent successfully!');
      setJoinRequestMessage('');
      // Reload team data
      await loadTeamData();
    } catch (error) {
      console.error('Failed to send join request:', error);
      alert('Failed to send join request: ' + (error.response?.data?.message || error.message));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Team Not Found</h1>
          <Link to={isSponsor ? "/dashboard" : "/teams"} className="text-[#0999B3] hover:text-[#0999B3]/80">
            ← {isSponsor ? "Back to Dashboard" : "Back to Teams"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to={isSponsor ? "/dashboard" : "/teams"} className="text-[#0999B3] hover:text-[#0999B3]/80 font-medium">
            ← {isSponsor ? "Back to Dashboard" : "Back to Teams"}
          </Link>
        </div>

        {/* Header Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden mb-8">
          <div className="p-8">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    team.is_open ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                  }`}>
                    {team.is_open ? 'OPEN TO JOIN' : 'CLOSED'}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {team.member_count}/{team.max_size} members
                  </span>
                </div>
                
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">{team.name}</h1>
                <p className="text-gray-600 dark:text-gray-300 text-lg mb-6">{team.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="flex items-center">
                    <div className="p-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg mr-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4]">🏆</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Hackathon</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{team.hackathon_name}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <div className="p-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg mr-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4]">👤</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Team Lead</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{team.created_by_username}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg mr-3">
                      <span className="text-purple-600 dark:text-purple-300">📅</span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Created</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{new Date(team.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="lg:w-64 flex flex-col space-y-3 mt-6 lg:mt-0">
                {isSponsor && (
                  <>
                    {connectionRequestStatus === 'pending' ? (
                      <div className="w-full bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-300 py-3 px-6 rounded-lg text-center text-sm font-medium">
                        ⏳ Connection request pending
                      </div>
                    ) : connectionRequestStatus === 'approved' ? (
                      <button 
                        onClick={() => setShowSponsorChat(true)}
                        className="w-full bg-[#0999B3] dark:bg-[#0bb8d4] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] dark:hover:bg-[#0999B3] font-semibold transition-colors"
                      >
                        💼 Chat with Team
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowConnectionModal(true)}
                        className="w-full bg-[#0999B3] dark:bg-[#0bb8d4] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] dark:hover:bg-[#0999B3] font-semibold transition-colors"
                      >
                        💬 Request to Connect
                      </button>
                    )}
                  </>
                )}
                {!isMember && !isOrganizer && !isSponsor && team.is_open && team.member_count < team.max_size && (
                  <button 
                    onClick={handleJoinTeam}
                    disabled={joining}
                    className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {joining ? 'Joining...' : 'Join Team'}
                  </button>
                )}
                {!isMember && !isOrganizer && !isSponsor && !team.is_open && team.member_count < team.max_size && (
                  <button 
                    onClick={() => {
                      const message = prompt('Why do you want to join this team?');
                      if (message) {
                        setJoinRequestMessage(message);
                        handleJoinRequest();
                      }
                    }}
                    className="w-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-3 px-6 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 font-semibold"
                  >
                    Request to Join
                  </button>
                )}
                {/* Always show buttons for members/team leads - they persist across refreshes */}
                {!loading && !authLoading && isMember && !isTeamLead && (
                  <>
                    <button 
                      onClick={() => setShowChat(true)}
                      className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] font-semibold"
                    >
                      Team Chat
                    </button>
                    {hasApprovedConnection && (
                      <button 
                        onClick={() => setShowSponsorChat(true)}
                        className="w-full bg-[#0999B3] dark:bg-[#0bb8d4] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] dark:hover:bg-[#0999B3] font-semibold"
                      >
                        💼 Sponsor Chat
                      </button>
                    )}
                  </>
                )}
                {!loading && !authLoading && isTeamLead && (
                  <>
                    <button
                      onClick={() => {
                        setShowManagement(!showManagement);
                        // Persist immediately
                        if (id) {
                          if (!showManagement) {
                            localStorage.setItem(`teamManagement_${id}`, 'true');
                          } else {
                            localStorage.removeItem(`teamManagement_${id}`);
                          }
                        }
                      }}
                      className="w-full bg-orange-600 text-white py-3 px-6 rounded-lg hover:bg-orange-700 font-semibold"
                    >
                      {showManagement ? 'Hide Management' : 'Manage Team'}
                    </button>
                    <button 
                      onClick={() => setShowChat(true)}
                      className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] font-semibold"
                    >
                      Team Chat
                    </button>
                    {hasApprovedConnection && (
                      <button 
                        onClick={() => setShowSponsorChat(true)}
                        className="w-full bg-[#0999B3] dark:bg-[#0bb8d4] text-white py-3 px-6 rounded-lg hover:bg-[#077a8f] dark:hover:bg-[#0999B3] font-semibold"
                      >
                        💼 Sponsor Chat
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-8">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex -mb-px">
              {['overview', 'members', 'project', ...(isMember ? ['requests'] : []), ...(!isSponsor ? ['resources', 'new-team'] : [])].map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab);
                    // Reload resources when clicking the resources tab
                    if (tab === 'resources' && isMember) {
                      loadTeamResources();
                    }
                  }}
                  className={`py-4 px-6 text-sm font-medium border-b-2 ${
                    activeTab === tab
                      ? 'border-[#0999B3] text-[#0999B3] dark:text-[#0bb8d4] dark:border-[#0bb8d4]'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  {tab === 'new-team' ? 'New Team' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {tab === 'new-team' && ((team.pending_requests?.length > 0) || (team.recent_members?.length > 0)) && (
                    <span className="ml-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4] px-2 py-1 rounded-full text-xs">
                      {(team.pending_requests?.length || 0) + (team.recent_members?.length || 0)}
                    </span>
                  )}
                  {tab === 'resources' && teamResources.length > 0 && (
                    <span className="ml-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4] px-2 py-1 rounded-full text-xs">
                      {teamResources.length}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {activeTab === 'overview' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Team Overview</h3>
                <div className="prose max-w-none">
                  <p className="text-gray-700 dark:text-gray-300 mb-6">{team.description}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-2 text-gray-900 dark:text-white">Team Goals</h4>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1">
                        <li>• Build innovative solutions for social impact</li>
                        <li>• Collaborate effectively as a remote team</li>
                        <li>• Learn new technologies and best practices</li>
                        <li>• Deliver a complete, functional project</li>
                      </ul>
                    </div>
                    
                    <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-2 text-gray-900 dark:text-white">Looking For</h4>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1">
                        <li>• Backend developers</li>
                        <li>• UI/UX designers</li>
                        <li>• DevOps experience</li>
                        <li>• Project management</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'members' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Team Members</h3>
                <div className="space-y-4">
                  {team.members.map((member) => (
                    <div key={member.user_id} className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center">
                          <span className="text-[#0999B3] dark:text-[#0bb8d4] font-semibold">
                            {member.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-semibold text-gray-900 dark:text-white">{member.username}</h4>
                            {member.role === 'lead' && (
                              <span className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-2 py-1 rounded-full text-xs font-medium">
                                Team Lead
                              </span>
                            )}
                          </div>
                          <p className="text-gray-600 dark:text-gray-400 text-sm">{member.email}</p>
                          {member.skills && member.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {member.skills.slice(0, 3).map((skill, index) => (
                                <span key={index} className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded text-xs">
                                  {skill}
                                </span>
                              ))}
                              {member.skills.length > 3 && (
                                <span className="text-gray-500 dark:text-gray-400 text-xs">+{member.skills.length - 3} more</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Joined {new Date(member.joined_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'project' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Team Project</h3>
                {teamProject ? (
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{teamProject.title}</h4>
                    <p className="text-gray-700 dark:text-gray-300 mb-4">{teamProject.description}</p>
                    <div className="flex items-center space-x-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        teamProject.status === 'completed' ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' :
                        teamProject.status === 'in_progress' ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' :
                        'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                      }`}>
                        {teamProject.status ? teamProject.status.replace('_', ' ').toUpperCase() : 'SUBMITTED'}
                      </span>
                      <Link to={`/projects/${teamProject.id}`} className="text-[#0999B3] hover:text-[#0999B3]/80 font-medium">
                        View Project Details →
                      </Link>
                      {isMember && (
                        <button
                          onClick={() => {
                            setProjectEditError('');
                            setProjectEditForm({
                              title: teamProject.title || '',
                              description: teamProject.description || '',
                              repo_link: teamProject.repo_link || '',
                              demo_video_link: teamProject.demo_video_link || ''
                            });
                            setProjectEditModalOpen(true);
                          }}
                          className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 underline"
                        >
                          Edit Project
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">💻</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No project has been started yet</p>
                    <button
                      onClick={() => {
                        if (!isMember) {
                          alert('You must be a team member to start a project.');
                          return;
                        }
                        setProjectError('');
                        setProjectModalOpen(true);
                      }}
                      disabled={!isMember || !!teamProject}
                      className="bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077a8f] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Start a Project
                    </button>
                    {!isMember && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Only team members can start a project.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'requests' && (
              <div>
                {/* Only render ConnectionRequests if user is confirmed to be a member */}
                {isMember && team && team.members && user && team.members.some(m => m.user_id === user.id) ? (
                  <>
                    <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Connection Requests</h3>
                    <p className="text-gray-600 dark:text-gray-300 mb-6">
                      {isTeamLead 
                        ? 'Manage connection requests from sponsors who want to connect with your team.'
                        : 'View connection requests from sponsors. Only the team lead can approve or decline requests.'}
                    </p>
                    {isMember && team && team.members && user && team.members.some(m => m.user_id === user.id) && (
                      <ConnectionRequests 
                        teamId={parseInt(id)} 
                        shouldLoad={true}
                      />
                    )}
                  </>
                ) : (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 text-center">
                    <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl">⚠️</span>
                    </div>
                    <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-300 mb-2">Access Restricted</h3>
                    <p className="text-yellow-800 dark:text-yellow-300">
                      You must be a team member to view connection requests.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'resources' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Mentor Resources</h3>
                {!isMember ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500 dark:text-gray-400">You must be a team member to view resources shared by mentors.</p>
                  </div>
                ) : resourcesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                  </div>
                ) : teamResources.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">📁</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-2">No resources shared yet</p>
                    <p className="text-sm text-gray-400 dark:text-gray-500">Your mentors will share PDFs and videos here when they upload resources for your team.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {teamResources.map((resource) => (
                      <div
                        key={resource.id}
                        className="bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600 p-6 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-2xl">
                                {resource.fileType === 'pdf' ? '📄' : '🎥'}
                              </span>
                              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{resource.title}</h4>
                            </div>
                            {resource.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-2">{resource.description}</p>
                            )}
                            <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                              <p>From: {resource.mentor.name}</p>
                              <p>File: {resource.fileName}</p>
                              <p>Size: {formatFileSize(resource.fileSize)}</p>
                              <p>Shared: {formatDate(resource.createdAt)}</p>
                              {resource.hackathon && (
                                <p>Hackathon: {resource.hackathon.name}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        <a
                          href={getFileUrl(resource.filePath)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block w-full bg-[#0999B3] text-white text-center px-4 py-2 rounded-lg hover:bg-[#077a8f] transition-colors font-medium"
                        >
                          View/Download
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'new-team' && isMember && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">New Team</h3>
                
                {/* Pending Join Requests (Visible to all members, but only team lead can approve) */}
                {team.pending_requests && team.pending_requests.length > 0 && (
                  <div className="mb-8">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Pending Join Requests</h4>
                    <div className="space-y-4">
                      {team.pending_requests.map((request) => (
                        <div key={request.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                                <span className="text-yellow-600 dark:text-yellow-300 font-semibold">
                                  {request.username.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <h4 className="font-semibold text-gray-900 dark:text-white">{request.username}</h4>
                                <p className="text-gray-600 dark:text-gray-400 text-sm">
                                  Requested {new Date(request.requested_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </p>
                              </div>
                            </div>
                            {isTeamLead && (
                              <div className="flex space-x-2">
                                <button 
                                  onClick={async () => {
                                    try {
                                      await teamAPI.acceptJoinRequest(id, request.id);
                                      alert('Join request accepted!');
                                      await loadTeamData();
                                    } catch (error) {
                                      alert('Failed to accept request: ' + (error.response?.data?.message || error.message));
                                    }
                                  }}
                                  className="bg-[#0999B3] text-white px-4 py-2 rounded hover:bg-[#077a8f] text-sm"
                                >
                                  Accept
                                </button>
                                <button 
                                  onClick={async () => {
                                    try {
                                      await teamAPI.rejectJoinRequest(id, request.id);
                                      alert('Join request rejected.');
                                      await loadTeamData();
                                    } catch (error) {
                                      alert('Failed to reject request: ' + (error.response?.data?.message || error.message));
                                    }
                                  }}
                                  className="bg-[#0999B3] dark:bg-[#0bb8d4] text-white px-4 py-2 rounded hover:bg-[#077a8f] dark:hover:bg-[#0999B3] text-sm"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                            {!isTeamLead && (
                              <span className="text-sm text-gray-500 dark:text-gray-400 italic">Waiting for team lead approval</span>
                            )}
                          </div>
                          <p className="text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 p-3 rounded">{request.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recently Joined Members */}
                {team.members && team.members.length > 0 && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recently Joined Members</h4>
                    <div className="space-y-4">
                      {team.members
                        .filter(member => member.joined_at)
                        .sort((a, b) => new Date(b.joined_at) - new Date(a.joined_at))
                        .slice(0, 10)
                        .map((member) => (
                          <div key={member.user_id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                                  member.role === 'lead' ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20' : 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20'
                                }`}>
                                  <span className={`font-semibold ${
                                    member.role === 'lead' ? 'text-[#0999B3] dark:text-[#0bb8d4]' : 'text-[#0999B3] dark:text-[#0bb8d4]'
                                  }`}>
                                    {member.username.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <h4 className="font-semibold text-gray-900 dark:text-white">{member.username}</h4>
                                    {member.role === 'lead' && (
                                      <span className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-2 py-1 rounded-full text-xs font-medium">
                                        Team Lead
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                                    Joined {new Date(member.joined_at).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                    {team.members.filter(member => member.joined_at).length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-gray-500 dark:text-gray-400">No recently joined members</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Empty State */}
                {(!team.pending_requests || team.pending_requests.length === 0) && 
                 (!team.members || team.members.filter(m => m.joined_at).length === 0) && (
                  <div className="text-center py-8">
                    <p className="text-gray-500 dark:text-gray-400">No pending requests or recent members</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Team Management Section */}
        {showManagement && isTeamLead && team && (
          <div className="mb-8">
            <TeamManagement
              team={team}
              onTeamUpdate={loadTeamData}
              isTeamLead={isTeamLead}
              isMember={isMember}
              onOpenChat={() => setShowChat(true)}
            />
          </div>
        )}

        {/* Join Request Form for Non-Members (Closed Teams) */}
        {!isMember && !isOrganizer && !isSponsor && !team.is_open && team.member_count < team.max_size && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Request to Join This Team</h3>
            <div className="space-y-4">
              <div>
                <label htmlFor="joinMessage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Why do you want to join this team?
                </label>
                <textarea
                  id="joinMessage"
                  value={joinRequestMessage}
                  onChange={(e) => setJoinRequestMessage(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
                  placeholder="Tell the team about your skills, experience, and why you'd be a good fit..."
                />
              </div>
              <button
                onClick={handleJoinRequest}
                className="bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#077a8f] font-medium"
              >
                Send Join Request
              </button>
            </div>
          </div>
        )}
      </div>
      {projectModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Start a New Project</h3>
                <button
                  onClick={() => {
                    setProjectModalOpen(false);
                    setProjectForm({
                      title: '',
                      description: '',
                      repo_link: '',
                      demo_video_link: '',
                      tech_stack: ''
                    });
                    setProjectError('');
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                >
                  ✕
                </button>
              </div>

              {projectError && (
                <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-2 rounded">
                  {projectError}
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!projectForm.title.trim() || !projectForm.description.trim() || !projectForm.repo_link.trim()) {
                    setProjectError('Title, description, and repository link are required.');
                    return;
                  }

                  setProjectSubmitting(true);
                  setProjectError('');
                  try {
                    const techStackArray = projectForm.tech_stack
                      .split(',')
                      .map(tech => tech.trim())
                      .filter(Boolean)
                      .map(tech => ({
                        name: tech,
                        category: 'general'
                      }));

                    const payload = {
                      team_id: parseInt(id, 10),
                      title: projectForm.title.trim(),
                      description: projectForm.description.trim(),
                      repo_link: projectForm.repo_link.trim(),
                      demo_video_link: projectForm.demo_video_link.trim() || null,
                      tech_stack: techStackArray
                    };

                    const response = await projectAPI.create(payload);
                    alert(response.data.message || 'Project submitted successfully!');
                    setTeamProject(response.data.project);
                    setProjectModalOpen(false);
                    setProjectForm({
                      title: '',
                      description: '',
                      repo_link: '',
                      demo_video_link: '',
                      tech_stack: ''
                    });
                  } catch (error) {
                    console.error('Failed to submit project:', error);
                    setProjectError(error.response?.data?.message || 'Failed to submit project');
                  } finally {
                    setProjectSubmitting(false);
                  }
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Project Title</label>
                  <input
                    type="text"
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="Enter project title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <textarea
                    value={projectForm.description}
                    onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="Describe your project idea"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Repository Link</label>
                  <input
                    type="url"
                    value={projectForm.repo_link}
                    onChange={(e) => setProjectForm({ ...projectForm, repo_link: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="https://github.com/your-team/project"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Demo Video Link (optional)</label>
                  <input
                    type="url"
                    value={projectForm.demo_video_link}
                    onChange={(e) => setProjectForm({ ...projectForm, demo_video_link: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="https://youtube.com/..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Technologies (comma separated)</label>
                  <input
                    type="text"
                    value={projectForm.tech_stack}
                    onChange={(e) => setProjectForm({ ...projectForm, tech_stack: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="React, Node.js, PostgreSQL"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Each technology will be tagged under the "general" category.</p>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setProjectModalOpen(false);
                      setProjectError('');
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={projectSubmitting}
                    className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#077a8f] disabled:opacity-50"
                  >
                    {projectSubmitting ? 'Submitting...' : 'Submit Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {projectEditModalOpen && teamProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Edit Project</h3>
                <button
                  onClick={() => {
                    setProjectEditModalOpen(false);
                    setProjectEditError('');
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                >
                  ✕
                </button>
              </div>

              {projectEditError && (
                <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-2 rounded">
                  {projectEditError}
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!projectEditForm.title.trim() || !projectEditForm.description.trim() || !projectEditForm.repo_link.trim()) {
                    setProjectEditError('Title, description, and repository link are required.');
                    return;
                  }

                  setProjectUpdating(true);
                  setProjectEditError('');
                  try {
                    const payload = {
                      title: projectEditForm.title.trim(),
                      description: projectEditForm.description.trim(),
                      repo_link: projectEditForm.repo_link.trim(),
                      demo_video_link: projectEditForm.demo_video_link.trim() || null
                    };

                    const response = await projectAPI.update(teamProject.id, payload);
                    alert(response.data.message || 'Project updated successfully!');
                    setTeamProject(prev => ({
                      ...prev,
                      ...response.data.project
                    }));
                    setProjectEditModalOpen(false);
                  } catch (error) {
                    console.error('Failed to update project:', error);
                    setProjectEditError(error.response?.data?.message || 'Failed to update project');
                  } finally {
                    setProjectUpdating(false);
                  }
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Project Title</label>
                  <input
                    type="text"
                    value={projectEditForm.title}
                    onChange={(e) => setProjectEditForm({ ...projectEditForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="Enter project title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <textarea
                    value={projectEditForm.description}
                    onChange={(e) => setProjectEditForm({ ...projectEditForm, description: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="Update your project description"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Repository Link</label>
                  <input
                    type="url"
                    value={projectEditForm.repo_link}
                    onChange={(e) => setProjectEditForm({ ...projectEditForm, repo_link: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="https://github.com/your-team/project"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Demo Video Link (optional)</label>
                  <input
                    type="url"
                    value={projectEditForm.demo_video_link}
                    onChange={(e) => setProjectEditForm({ ...projectEditForm, demo_video_link: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0999B3]"
                    placeholder="https://youtube.com/..."
                  />
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Tech stack editing is not available yet. Please contact an organizer if you need to adjust technologies.
                </p>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setProjectEditModalOpen(false);
                      setProjectEditError('');
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={projectUpdating}
                    className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#077a8f] disabled:opacity-50"
                  >
                    {projectUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Team Chat Modal (Internal Team Chat) */}
      {showChat && (
        <TeamChat 
          teamId={id} 
          onClose={() => {
            setShowChat(false);
            // Clear from localStorage when closing
            if (id) {
              localStorage.removeItem(`teamChat_${id}`);
            }
          }} 
        />
      )}

      {/* Sponsor-Team Chat Modal (Separate from Team Chat) */}
      {showSponsorChat && (hasApprovedConnection || connectionRequestStatus === 'approved') && (
        <SponsorTeamChat 
          teamId={id} 
          onClose={() => {
            setShowSponsorChat(false);
          }} 
        />
      )}

      {/* Connection Request Modal */}
      {isSponsor && (
        <RequestConnectionModal
          isOpen={showConnectionModal}
          onClose={() => setShowConnectionModal(false)}
          targetType="team"
          targetId={parseInt(id)}
          targetName={team?.name || 'Team'}
          onSuccess={() => {
            setConnectionRequestStatus('pending');
            setShowConnectionModal(false);
          }}
        />
      )}
    </div>
  );
}
