// src/pages/Profile.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { userAPI, hackathonAPI, teamAPI, projectAPI, judgingAPI, mentorAPI, sponsorAPI, adminAPI, getImageUrl } from '../services/api';
import ConnectionRequests from '../components/ConnectionRequests';
import React from 'react';

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [userStats, setUserStats] = useState({
    hackathonsJoined: 0,
    projectsSubmitted: 0,
    teamsJoined: 0,
    awardsWon: 0,
    mentoredTeams: 0,
    sessionsConducted: 0,
    feedbackProvided: 0
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [imageError, setImageError] = useState(false);
  
  // Data for tabs
  const [hackathons, setHackathons] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [activity, setActivity] = useState([]);
  // Mentor-specific data
  const [sessions, setSessions] = useState([]);
  const [assignedTeams, setAssignedTeams] = useState([]);
  // Sponsor-specific data
  const [sponsorships, setSponsorships] = useState([]);
  const [advertisements, setAdvertisements] = useState([]);
  const [sponsorParticipants, setSponsorParticipants] = useState([]);
  const [sponsorTeams, setSponsorTeams] = useState([]);
  // Admin-specific data
  const [organizers, setOrganizers] = useState([]);
  const [tabLoading, setTabLoading] = useState({
    hackathons: false,
    projects: false,
    teams: false,
    activity: false,
    sessions: false,
    assignedTeams: false,
    sponsorships: false,
    advertisements: false,
    sponsorParticipants: false,
    organizers: false
  });

  useEffect(() => {
    if (user) {
      loadProfileData();
    }
  }, [user]);

  // Handle hash-based tab navigation (e.g., /profile#hackathons)
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash && ['overview', 'hackathons', 'projects', 'teams', 'requests', 'activity', 'sessions', 'assignedTeams', 'sponsorships', 'advertisements', 'sponsorParticipants', 'organizers'].includes(hash)) {
      setActiveTab(hash);
    }
  }, []);

  const loadProfileData = async () => {
    try {
      // Fetch full profile with all fields including created_at
      const response = await userAPI.getMyProfile();
      setProfile(response.data.user);
      setImageError(false); // Reset image error when loading profile
      
      // Load initial stats and data
      await loadStats();
    } catch (error) {
      console.error('Failed to load profile:', error);
      // Fallback to user from context if API fails
      setProfile(user);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      // Use profile state or fallback to user from context
      const userRole = profile?.role || user?.role;
      
      if (userRole === 'organizer') {
        // For organizers, get hackathons they created and calculate stats
        const hackathonsRes = await hackathonAPI.getMyHackathons().catch(() => ({ data: { hackathons: [] } }));
        const hackathonsData = hackathonsRes.data.hackathons || [];
        
        // Calculate total participants and submissions
        let totalParticipants = 0;
        let totalSubmissions = 0;
        let activeHackathons = 0;
        
        for (const hackathon of hackathonsData) {
          try {
            const participantsRes = await hackathonAPI.getParticipants(hackathon.id).catch(() => ({ data: { participants: [] } }));
            totalParticipants += (participantsRes.data.participants || []).length;
          } catch (error) {
            console.error(`Failed to load participants for hackathon ${hackathon.id}:`, error);
          }
          
          try {
            const projectsRes = await projectAPI.getAll({ hackathon_id: hackathon.id, limit: 1000 }).catch(() => ({ data: { projects: [] } }));
            totalSubmissions += (projectsRes.data.projects || []).length;
          } catch (error) {
            console.error(`Failed to load projects for hackathon ${hackathon.id}:`, error);
          }
          
          if (hackathon.status === 'published' || hackathon.status === 'ongoing') {
            activeHackathons++;
          }
        }
        
        setUserStats({
          hackathonsJoined: hackathonsData.length, // Total hackathons created
          projectsSubmitted: totalSubmissions, // Total project submissions
          teamsJoined: totalParticipants, // Total participants
          awardsWon: activeHackathons // Active hackathons
        });
      } else if (userRole === 'judge') {
        // For judges, get hackathons they're assigned to and their project assignments
        const [hackathonsRes, assignmentsRes] = await Promise.all([
          judgingAPI.getMyHackathons().catch(() => ({ data: { hackathons: [] } })),
          judgingAPI.getMyAssignments().catch(() => ({ data: { assignments: [] } }))
        ]);
        
        const hackathonsData = hackathonsRes.data.hackathons || [];
        const assignments = assignmentsRes.data.assignments || [];
        
        // Calculate completed evaluations and average score
        const completedEvaluations = assignments.filter(a => 
          a.evaluation_status === 'completed' && a.average_score !== null
        );
        const averageScore = completedEvaluations.length > 0
          ? Math.round(
              completedEvaluations.reduce((sum, a) => sum + parseFloat(a.average_score || 0), 0) / 
              completedEvaluations.length
            )
          : 0;
        
        setUserStats({
          hackathonsJoined: hackathonsData.length, // Assigned hackathons
          projectsSubmitted: assignments.length, // Projects assigned
          teamsJoined: completedEvaluations.length, // Evaluations completed
          awardsWon: averageScore // Average score
        });
      } else if (userRole === 'mentor') {
        // For mentors, get hackathons they're assigned to and mentor stats
        const [hackathonsRes, statsRes] = await Promise.all([
          mentorAPI.getMyHackathons().catch(() => ({ data: { hackathons: [] } })),
          mentorAPI.getStats().catch(() => ({ data: { stats: {} } }))
        ]);
        
        const hackathonsData = hackathonsRes.data.hackathons || [];
        const stats = statsRes.data.stats || {};
        
        setUserStats({
          hackathonsJoined: hackathonsData.length,
          projectsSubmitted: 0, // Not applicable for mentors
          teamsJoined: stats.mentoredTeams || 0,
          awardsWon: 0,
          mentoredTeams: stats.mentoredTeams || 0,
          sessionsConducted: stats.sessionsConducted || 0,
          feedbackProvided: stats.feedbackProvided || 0
        });
      } else if (userRole === 'sponsor') {
        // For sponsors, get sponsor stats
        const statsRes = await sponsorAPI.getStats().catch(() => ({ data: {} }));
        const stats = statsRes.data || {};
        
        setUserStats({
          hackathonsJoined: stats.totalSponsoredHackathons || 0,
          projectsSubmitted: stats.totalSponsoredProjects || 0,
          teamsJoined: stats.activeSponsorships || 0,
          awardsWon: stats.activeAdvertisements || 0
        });
      } else if (userRole === 'admin') {
        // For admins, get system statistics
        const statsRes = await adminAPI.getStats().catch(() => ({ data: { stats: {} } }));
        const stats = statsRes.data.stats || {};
        
        // Calculate totals from user stats
        const totalUsers = (stats.users || []).reduce((sum, u) => sum + parseInt(u.count || 0), 0);
        const approvedOrganizers = (stats.users || []).find(u => u.role === 'organizer')?.approved_count || 0;
        
        setUserStats({
          hackathonsJoined: stats.totalHackathons || 0,
          projectsSubmitted: stats.totalProjects || 0,
          teamsJoined: stats.totalTeams || 0,
          awardsWon: totalUsers,
          pendingOrganizers: stats.pendingOrganizers || 0,
          approvedOrganizers: approvedOrganizers
        });
      } else {
        // For participants, fetch all data in parallel to calculate stats
        const [hackathonsRes, teamsRes, projectsRes] = await Promise.all([
          hackathonAPI.getMyRegistrations().catch(() => ({ data: { registrations: [] } })),
          teamAPI.getMyTeams().catch(() => ({ data: { teams: [] } })),
          projectAPI.getMyTeamProject().catch(() => ({ data: { project: null } }))
        ]);

        const hackathonsData = hackathonsRes.data.registrations || [];
        const teamsData = teamsRes.data.teams || [];
        const projectData = projectsRes.data.project ? [projectsRes.data.project] : [];

        // Update stats
        setUserStats({
          hackathonsJoined: hackathonsData.length,
          projectsSubmitted: projectData.length,
          teamsJoined: teamsData.length,
          awardsWon: 0 // TODO: Implement awards tracking
        });
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadHackathons = async () => {
    if (hackathons.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, hackathons: true }));
    try {
      const userRole = profile?.role || user?.role;
      
      // For organizers, get hackathons they created
      if (userRole === 'organizer') {
        const response = await hackathonAPI.getMyHackathons();
        setHackathons(response.data.hackathons || []);
      } 
      // For judges, get hackathons they're assigned to (from hackathon_judges table)
      else if (userRole === 'judge') {
        const response = await judgingAPI.getMyHackathons();
        setHackathons(response.data.hackathons || []);
      } 
      // For mentors, get hackathons they're assigned to (from hackathon_mentors table)
      else if (userRole === 'mentor') {
        const response = await mentorAPI.getMyHackathons();
        setHackathons(response.data.hackathons || []);
      }
      // For participants, get hackathons they registered for
      else {
        const response = await hackathonAPI.getMyRegistrations();
        setHackathons(response.data.registrations || []);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setHackathons([]);
    } finally {
      setTabLoading(prev => ({ ...prev, hackathons: false }));
    }
  };

  const loadProjects = async () => {
    if (projects.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, projects: true }));
    try {
      const response = await projectAPI.getMyTeamProject();
      if (response.data.project) {
        setProjects([response.data.project]);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Failed to load projects:', error);
      setProjects([]);
    } finally {
      setTabLoading(prev => ({ ...prev, projects: false }));
    }
  };

  const loadTeams = async () => {
    if (teams.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, teams: true }));
    try {
      const response = await teamAPI.getMyTeams();
      setTeams(response.data.teams || []);
    } catch (error) {
      console.error('Failed to load teams:', error);
      setTeams([]);
    } finally {
      setTabLoading(prev => ({ ...prev, teams: false }));
    }
  };

  const loadSessions = async () => {
    if (sessions.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, sessions: true }));
    try {
      const response = await mentorAPI.getAllSessions();
      setSessions(response.data.sessions || []);
    } catch (error) {
      console.error('Failed to load sessions:', error);
      setSessions([]);
    } finally {
      setTabLoading(prev => ({ ...prev, sessions: false }));
    }
  };

  const loadAssignedTeams = async () => {
    if (assignedTeams.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, assignedTeams: true }));
    try {
      const response = await mentorAPI.getAssignedTeams();
      setAssignedTeams(response.data.teams || []);
    } catch (error) {
      console.error('Failed to load assigned teams:', error);
      setAssignedTeams([]);
    } finally {
      setTabLoading(prev => ({ ...prev, assignedTeams: false }));
    }
  };

  const loadActivity = async () => {
    if (activity.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, activity: true }));
    try {
      const activities = [];
      const userRole = profile?.role || user?.role;
      
      if (userRole === 'organizer') {
        // For organizers, show hackathons they created
        const hackathonsRes = await hackathonAPI.getMyHackathons().catch(() => ({ data: { hackathons: [] } }));
        
        (hackathonsRes.data.hackathons || []).forEach(hackathon => {
          activities.push({
            type: 'hackathon_created',
            title: `Created hackathon ${hackathon.name}`,
            date: hackathon.created_at,
            link: `/hackathons/${hackathon.id}`
          });
        });
      } else if (userRole === 'judge') {
        // For judges, show hackathons they're assigned to
        const hackathonsRes = await judgingAPI.getMyHackathons().catch(() => ({ data: { hackathons: [] } }));
        
        (hackathonsRes.data.hackathons || []).forEach(hackathon => {
          activities.push({
            type: 'hackathon_assigned',
            title: `Assigned to judge ${hackathon.hackathon_name} (${hackathon.assigned_projects_count || 0} project${hackathon.assigned_projects_count !== 1 ? 's' : ''})`,
            date: hackathon.assigned_at,
            link: `/hackathons/${hackathon.hackathon_id}`
          });
        });
      } else if (userRole === 'mentor') {
        // For mentors, show hackathons, sessions, and team assignments
        const [hackathonsRes, sessionsRes, teamsRes] = await Promise.all([
          mentorAPI.getMyHackathons().catch(() => ({ data: { hackathons: [] } })),
          mentorAPI.getAllSessions().catch(() => ({ data: { sessions: [] } })),
          mentorAPI.getAssignedTeams().catch(() => ({ data: { teams: [] } }))
        ]);
        
        // Add hackathon assignments
        (hackathonsRes.data.hackathons || []).forEach(hackathon => {
          activities.push({
            type: 'hackathon_assigned',
            title: `Assigned to mentor hackathon ${hackathon.hackathon_name}`,
            date: hackathon.assigned_at,
            link: `/hackathons/${hackathon.hackathon_id}`
          });
        });
        
        // Add sessions
        (sessionsRes.data.sessions || []).forEach(session => {
          activities.push({
            type: 'session_' + session.status,
            title: `${session.status === 'completed' ? 'Completed' : session.status === 'scheduled' ? 'Scheduled' : 'Conducted'} session with ${session.team.name}`,
            date: session.scheduledAt || session.createdAt,
            link: `/mentor/sessions`
          });
        });
        
        // Add team assignments
        (teamsRes.data.teams || []).forEach(team => {
          activities.push({
            type: 'team_assigned',
            title: `Assigned to mentor team ${team.team.name}`,
            date: team.assignedAt,
            link: `/teams/${team.team.id}`
          });
        });
      } else if (userRole === 'sponsor') {
        // For sponsors, show sponsorships and advertisements
        const [sponsorshipsRes, adsRes] = await Promise.all([
          sponsorAPI.getMySponsorships().catch(() => ({ data: { sponsorships: [] } })),
          sponsorAPI.getMyAdvertisements().catch(() => ({ data: { advertisements: [] } }))
        ]);
        
        // Add sponsorship requests
        (sponsorshipsRes.data.sponsorships || []).forEach(sponsorship => {
          activities.push({
            type: 'sponsorship_requested',
            title: `Requested sponsorship for ${sponsorship.hackathon_name} ($${parseFloat(sponsorship.amount || 0).toLocaleString()})`,
            date: sponsorship.sponsored_at || sponsorship.created_at,
            link: `/sponsor/sponsorships`
          });
        });
        
        // Add advertisements
        (adsRes.data.advertisements || []).forEach(ad => {
          activities.push({
            type: 'advertisement_created',
            title: `Created advertisement: ${ad.title}`,
            date: ad.created_at,
            link: `/sponsor/advertisements`
          });
        });
      } else if (userRole === 'admin') {
        // For admins, show organizer approvals/rejections and system activities
        const organizersRes = await adminAPI.getAllOrganizers('all').catch(() => ({ data: { organizers: [] } }));
        
        (organizersRes.data.organizers || []).forEach(organizer => {
          if (organizer.approved_at) {
            activities.push({
              type: 'organizer_approved',
              title: `Approved organizer: ${organizer.username}`,
              date: organizer.approved_at,
              link: `/admin/organizers`
            });
          } else if (organizer.rejection_date) {
            activities.push({
              type: 'organizer_rejected',
              title: `Rejected organizer: ${organizer.username}`,
              date: organizer.rejection_date,
              link: `/admin/organizers`
            });
          }
        });
      } else {
        // For participants, combine data from hackathons, teams, and projects
        const [hackathonsRes, teamsRes, projectsRes] = await Promise.all([
          hackathonAPI.getMyRegistrations().catch(() => ({ data: { registrations: [] } })),
          teamAPI.getMyTeams().catch(() => ({ data: { teams: [] } })),
          projectAPI.getMyTeamProject().catch(() => ({ data: { project: null } }))
        ]);

        // Add hackathon registrations
        (hackathonsRes.data.registrations || []).forEach(reg => {
          activities.push({
            type: 'hackathon_registration',
            title: `Registered for ${reg.hackathon_name}`,
            date: reg.registration_date,
            link: `/hackathons/${reg.hackathon_id}`
          });
        });

        // Add team memberships
        (teamsRes.data.teams || []).forEach(team => {
          activities.push({
            type: 'team_joined',
            title: `Joined team ${team.name}`,
            date: team.created_at,
            link: `/teams/${team.id}`
          });
        });

        // Add project submissions
        if (projectsRes.data.project) {
          activities.push({
            type: 'project_submitted',
            title: `Submitted project ${projectsRes.data.project.name || 'Untitled'}`,
            date: projectsRes.data.project.submitted_at || projectsRes.data.project.created_at,
            link: `/projects/${projectsRes.data.project.id}`
          });
        }
      }

      // Sort by date (newest first)
      activities.sort((a, b) => new Date(b.date) - new Date(a.date));
      setActivity(activities);
    } catch (error) {
      console.error('Failed to load activity:', error);
      setActivity([]);
    } finally {
      setTabLoading(prev => ({ ...prev, activity: false }));
    }
  };

  // Sponsor-specific loading functions
  const loadSponsorships = async () => {
    if (sponsorships.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, sponsorships: true }));
    try {
      const response = await sponsorAPI.getMySponsorships();
      setSponsorships(response.data.sponsorships || []);
    } catch (error) {
      console.error('Failed to load sponsorships:', error);
      setSponsorships([]);
    } finally {
      setTabLoading(prev => ({ ...prev, sponsorships: false }));
    }
  };

  const loadAdvertisements = async () => {
    if (advertisements.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, advertisements: true }));
    try {
      const response = await sponsorAPI.getMyAdvertisements();
      setAdvertisements(response.data.advertisements || []);
    } catch (error) {
      console.error('Failed to load advertisements:', error);
      setAdvertisements([]);
    } finally {
      setTabLoading(prev => ({ ...prev, advertisements: false }));
    }
  };

  const loadSponsorParticipants = async () => {
    if (sponsorParticipants.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, sponsorParticipants: true }));
    try {
      const [participantsRes, teamsRes] = await Promise.all([
        sponsorAPI.getParticipants().catch(() => ({ data: { participants: [] } })),
        sponsorAPI.getTeams().catch(() => ({ data: { teams: [] } }))
      ]);
      setSponsorParticipants(participantsRes.data.participants || []);
      setSponsorTeams(teamsRes.data.teams || []);
    } catch (error) {
      console.error('Failed to load sponsor participants:', error);
      setSponsorParticipants([]);
      setSponsorTeams([]);
    } finally {
      setTabLoading(prev => ({ ...prev, sponsorParticipants: false }));
    }
  };

  // Admin-specific loading functions
  const loadOrganizers = async () => {
    if (organizers.length > 0) return; // Already loaded
    
    setTabLoading(prev => ({ ...prev, organizers: true }));
    try {
      const response = await adminAPI.getAllOrganizers('pending');
      setOrganizers(response.data.organizers || []);
    } catch (error) {
      console.error('Failed to load organizers:', error);
      setOrganizers([]);
    } finally {
      setTabLoading(prev => ({ ...prev, organizers: false }));
    }
  };

  // Load data when tab changes
  useEffect(() => {
    if (activeTab === 'hackathons') {
      loadHackathons();
    } else if (activeTab === 'projects') {
      loadProjects();
    } else if (activeTab === 'requests') {
      // Connection requests are loaded by the component
    } else if (activeTab === 'teams') {
      loadTeams();
    } else if (activeTab === 'activity') {
      loadActivity();
    } else if (activeTab === 'sessions') {
      loadSessions();
    } else if (activeTab === 'assignedTeams') {
      loadAssignedTeams();
    } else if (activeTab === 'sponsorships') {
      loadSponsorships();
    } else if (activeTab === 'advertisements') {
      loadAdvertisements();
    } else if (activeTab === 'sponsorParticipants') {
      loadSponsorParticipants();
    } else if (activeTab === 'organizers') {
      loadOrganizers();
    }
  }, [activeTab]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 dark:border-blue-400 border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Please Log In</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">You need to be logged in to view your profile.</p>
          <Link to="/login" className="bg-blue-600 dark:bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-4 sm:py-6 lg:py-8">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8">
        
        {/* Back Navigation */}
        <div className="mb-4 sm:mb-6">
          <Link to="/dashboard" className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 font-medium text-sm sm:text-base">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Profile Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md dark:shadow-gray-900/50 overflow-hidden mb-6 sm:mb-8">
          <div className="h-24 sm:h-32 bg-gradient-to-b from-[#0bb8d4] to-[#066a82]"></div>
          <div className="px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between -mt-12 sm:-mt-16">
              <div className="flex items-end flex-1 min-w-0">
                <div className="w-24 h-24 sm:w-32 sm:h-32 bg-white dark:bg-gray-800 rounded-full border-4 border-white dark:border-gray-800 shadow-lg flex items-center justify-center overflow-hidden flex-shrink-0">
                  {profile?.profile_picture_url && !imageError ? (
                    <img 
                      src={getImageUrl(profile.profile_picture_url)} 
                      alt={profile.username}
                      className="w-full h-full rounded-full object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                      <span className="text-2xl sm:text-4xl text-gray-400 dark:text-gray-300 font-semibold">
                        {profile?.username?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                <div className="ml-3 sm:ml-6 mb-2 sm:mb-4 min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{profile?.username}</h1>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 truncate">{profile?.email}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${
                      profile?.role === 'organizer' ? 'bg-purple-100 text-purple-800' :
                      profile?.role === 'judge' ? 'bg-orange-100 text-orange-800' :
                      profile?.role === 'mentor' ? 'bg-[#E6F7FA] text-[#0999B3]' :
                      profile?.role === 'sponsor' ? 'bg-blue-100 text-blue-800' :
                      profile?.role === 'admin' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)}
                    </span>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                      {profile?.created_at 
                        ? `Joined ${new Date(profile.created_at).toLocaleDateString()}`
                        : 'Member'
                      }
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4 md:mt-0">
                <Link
                  to="/profile/edit"
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 px-4 sm:px-6 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 font-medium text-sm sm:text-base text-center"
                >
                  Edit Profile
                </Link>
                <Link
                  to="/profile/change-password"
                  className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F] font-medium text-sm sm:text-base text-center"
                >
                  Change Password
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
          {(() => {
            const userRole = profile?.role || user?.role;
            
            if (userRole === 'organizer') {
              return (
                <>
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-purple-600 dark:text-purple-400 text-lg sm:text-xl">🏆</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.hackathonsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Hackathons Created</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-green-600 dark:text-green-400 text-xl">💻</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.projectsSubmitted || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Project Submissions</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-blue-600 dark:text-blue-400 text-xl">👥</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.teamsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Participants</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-yellow-600 dark:text-yellow-400 text-xl">⭐</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.awardsWon || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Active Hackathons</p>
                  </div>
                </>
              );
            }
            
            if (userRole === 'judge') {
              return (
                <>
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-orange-600 dark:text-orange-400 text-lg sm:text-xl">🏆</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.hackathonsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Assigned Hackathons</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-green-600 dark:text-green-400 text-lg sm:text-xl">💻</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.projectsSubmitted || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Projects Assigned</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-blue-600 dark:text-blue-400 text-lg sm:text-xl">👥</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.teamsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Evaluations Completed</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-yellow-600 dark:text-yellow-400 text-lg sm:text-xl">⭐</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.awardsWon || 0}%</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Average Score</p>
                  </div>
                </>
              );
            }
            
            if (userRole === 'mentor') {
              return (
                <>
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#E6F7FA] dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4] text-lg sm:text-xl">🏆</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.hackathonsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Assigned Hackathons</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#E6F7FA] dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4] text-lg sm:text-xl">👥</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.mentoredTeams || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Mentored Teams</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#E6F7FA] dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4] text-lg sm:text-xl">💬</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.sessionsConducted || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Sessions Conducted</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#E6F7FA] dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-[#0999B3] dark:text-[#0bb8d4] text-lg sm:text-xl">📝</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.feedbackProvided || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Feedback Provided</p>
                  </div>
                </>
              );
            }
            
            if (userRole === 'sponsor') {
              return (
                <>
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-blue-600 dark:text-blue-400 text-lg sm:text-xl">🏆</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.hackathonsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Sponsored Hackathons</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-green-600 dark:text-green-400 text-lg sm:text-xl">💻</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.projectsSubmitted || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Sponsored Projects</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-purple-600 dark:text-purple-400 text-lg sm:text-xl">👥</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.teamsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Active Sponsorships</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-yellow-600 dark:text-yellow-400 text-lg sm:text-xl">⭐</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.awardsWon || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Active Advertisements</p>
                  </div>
                </>
              );
            }
            
            if (userRole === 'admin') {
              return (
                <>
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-red-600 dark:text-red-400 text-lg sm:text-xl">👥</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.awardsWon || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Users</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-yellow-600 dark:text-yellow-400 text-lg sm:text-xl">⏳</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.pendingOrganizers || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Pending Organizers</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-green-600 dark:text-green-400 text-lg sm:text-xl">🏆</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.hackathonsJoined || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Hackathons</p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-blue-600 dark:text-blue-400 text-lg sm:text-xl">💻</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.projectsSubmitted || 0}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Projects</p>
                  </div>
                </>
              );
            }
            
            return (
              <>
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <span className="text-blue-600 dark:text-blue-400 text-lg sm:text-xl">🏆</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.hackathonsJoined}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Hackathons Joined</p>
                  </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                    <span className="text-green-600 dark:text-green-400 text-lg sm:text-xl">💻</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.projectsSubmitted}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Projects Submitted</p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                    <span className="text-purple-600 dark:text-purple-400 text-lg sm:text-xl">👥</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.teamsJoined}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Teams Joined</p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4 lg:p-6 text-center">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                    <span className="text-yellow-600 dark:text-yellow-400 text-lg sm:text-xl">⭐</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{userStats.awardsWon}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Awards Won</p>
                </div>
              </>
            );
          })()}
        </div>

        {/* Tab Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md dark:shadow-gray-900/50 mb-6 sm:mb-8 overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex -mb-px overflow-x-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {(() => {
                // Show different tabs based on user role
                const userRole = profile?.role || user?.role;
                let tabs = [];
                let tabLabels = {};
                
                if (userRole === 'organizer') {
                  tabs = ['overview', 'hackathons', 'activity'];
                  tabLabels = { hackathons: 'Hackathons You Created' };
                } else if (userRole === 'judge') {
                  tabs = ['overview', 'hackathons', 'activity'];
                  tabLabels = { hackathons: 'Assigned Hackathons' };
                } else if (userRole === 'mentor') {
                  tabs = ['overview', 'hackathons', 'sessions', 'assignedTeams', 'activity'];
                  tabLabels = { 
                    hackathons: 'Assigned Hackathons',
                    sessions: 'Mentoring Sessions',
                    assignedTeams: 'Assigned Teams'
                  };
                } else if (userRole === 'sponsor') {
                  tabs = ['overview', 'sponsorships', 'advertisements', 'sponsorParticipants', 'activity'];
                  tabLabels = { 
                    sponsorships: 'My Sponsorships',
                    advertisements: 'Advertisements',
                    sponsorParticipants: 'Participants & Teams'
                  };
                } else if (userRole === 'admin') {
                  tabs = ['overview', 'organizers', 'activity'];
                  tabLabels = { 
                    organizers: 'Pending Organizers'
                  };
                } else {
                  // Participant tabs - add 'requests' for connection requests
                  tabs = ['overview', 'hackathons', 'projects', 'teams', 'requests', 'activity'];
                  tabLabels = { requests: 'Connection Requests' };
                }
                
                return tabs.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-3 sm:py-4 px-3 sm:px-6 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap flex-shrink-0 ${
                      activeTab === tab
                        ? 'border-[#0999B3] dark:border-[#0bb8d4] text-[#0999B3] dark:text-[#0bb8d4]'
                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {tabLabels[tab] || tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ));
              })()}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-4 sm:p-6 lg:p-8 overflow-x-auto">
            {activeTab === 'overview' && (
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">About Me</h3>
                {profile?.bio ? (
                  <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mb-4 sm:mb-6 break-words">{profile.bio}</p>
                ) : (
                  <div className="text-center py-6 sm:py-8">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-xl sm:text-2xl text-gray-400 dark:text-gray-500">📝</span>
                    </div>
                    <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mb-4">No bio added yet</p>
                    <Link
                      to="/profile/edit"
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm sm:text-base"
                    >
                      Add a bio to your profile
                    </Link>
                  </div>
                )}

                {profile?.skills && profile.skills.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 sm:mb-3 text-sm sm:text-base text-gray-900 dark:text-white">Skills & Technologies</h4>
                    <div className="flex flex-wrap gap-2">
                      {profile.skills.map((skill, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'hackathons' && (
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">
                  {(() => {
                    const userRole = profile?.role || user?.role;
                    if (userRole === 'organizer') return 'Hackathons You Created';
                    if (userRole === 'judge') return 'Assigned Hackathons';
                    if (userRole === 'mentor') return 'Assigned Hackathons';
                    return 'My Hackathons';
                  })()}
                </h3>
                {tabLoading.hackathons ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading hackathons...</p>
                  </div>
                ) : hackathons.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">🏆</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">
                      {(() => {
                        const userRole = profile?.role || user?.role;
                        if (userRole === 'organizer') return "You haven't created any hackathons yet";
                        if (userRole === 'judge') return "You haven't been assigned to any hackathons yet";
                        if (userRole === 'mentor') return "You haven't been assigned to any hackathons yet";
                        return "You haven't joined any hackathons yet";
                      })()}
                    </p>
                    <Link
                      to={(() => {
                        const userRole = profile?.role || user?.role;
                        if (userRole === 'organizer') return '/hackathons/create';
                        return '/hackathons';
                      })()}
                      className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F] font-medium"
                    >
                      {(() => {
                        const userRole = profile?.role || user?.role;
                        if (userRole === 'organizer') return 'Create Your First Hackathon';
                        if (userRole === 'judge') return 'Browse Hackathons';
                        if (userRole === 'mentor') return 'Browse Hackathons';
                        return 'Explore Hackathons';
                      })()}
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {hackathons.map((item) => {
                      const userRole = profile?.role || user?.role;
                      const isOrganizer = userRole === 'organizer';
                      const isJudge = userRole === 'judge';
                      const isMentor = userRole === 'mentor';
                      
                      // For organizers, item is a hackathon object
                      // For judges, item is a hackathon object with assigned_projects_count
                      // For mentors, item is a hackathon object with assigned_teams_count
                      // For participants, item is a registration object
                      const hackathon = isOrganizer ? item : (isJudge ? item : (isMentor ? item : null));
                      const registration = (!isOrganizer && !isJudge && !isMentor) ? item : null;
                      
                      return (
                        <Link
                          key={isOrganizer ? hackathon.id : (isJudge ? hackathon.hackathon_id : (isMentor ? hackathon.hackathon_id : registration.id))}
                          to={`/hackathons/${isOrganizer ? hackathon.id : (isJudge ? hackathon.hackathon_id : (isMentor ? hackathon.hackathon_id : registration.hackathon_id))}`}
                          className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-4 sm:p-6 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <h4 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">
                                {isOrganizer ? hackathon.name : (isJudge ? hackathon.hackathon_name : (isMentor ? hackathon.hackathon_name : registration.hackathon_name))}
                              </h4>
                              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1 break-words">
                                {isOrganizer 
                                  ? `Created on ${new Date(hackathon.created_at).toLocaleDateString()}`
                                  : isJudge
                                  ? `Assigned as judge - ${hackathon.assigned_projects_count || 0} project(s) to evaluate`
                                  : isMentor
                                  ? `Assigned as mentor - ${hackathon.assigned_teams_count || 0} team(s) assigned`
                                  : `Registered on ${new Date(registration.registration_date).toLocaleDateString()}`
                                }
                              </p>
                              <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-2">
                                <span className={`text-xs px-2 py-1 rounded flex-shrink-0 ${
                                  (isOrganizer ? hackathon.status : (isJudge ? hackathon.status : (isMentor ? hackathon.status : registration.hackathon_status))) === 'upcoming' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' :
                                  (isOrganizer ? hackathon.status : (isJudge ? hackathon.status : (isMentor ? hackathon.status : registration.hackathon_status))) === 'ongoing' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                                  (isOrganizer ? hackathon.status : (isJudge ? hackathon.status : (isMentor ? hackathon.status : registration.hackathon_status))) === 'published' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' :
                                  'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                                }`}>
                                  {isOrganizer ? hackathon.status : (isJudge ? hackathon.status : (isMentor ? hackathon.status : registration.hackathon_status))}
                                </span>
                                {(isJudge || isMentor) && hackathon.assigned_at && (
                                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                    Assigned on {new Date(hackathon.assigned_at).toLocaleDateString()}
                                  </span>
                                )}
                                {(isOrganizer ? hackathon.start_date : (isJudge ? hackathon.start_date : (isMentor ? hackathon.start_date : registration.start_date))) && (
                                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                    {new Date(isOrganizer ? hackathon.start_date : (isJudge ? hackathon.start_date : (isMentor ? hackathon.start_date : registration.start_date))).toLocaleDateString()} - {new Date(isOrganizer ? hackathon.end_date : (isJudge ? hackathon.end_date : (isMentor ? hackathon.end_date : registration.end_date))).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              {(isOrganizer || isJudge || isMentor) && hackathon.description && (
                                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2 break-words">{hackathon.description}</p>
                              )}
                            </div>
                            <svg className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'projects' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">My Projects</h3>
                {tabLoading.projects ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading projects...</p>
                  </div>
                ) : projects.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">💻</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No projects submitted yet</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm">Join a hackathon and start building!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {projects.map((project) => (
                      <Link
                        key={project.id}
                        to={`/projects/${project.id}`}
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{project.name || 'Untitled Project'}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">{project.description}</p>
                            <div className="flex items-center gap-4 mt-3">
                              {project.hackathon_name && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">Hackathon: {project.hackathon_name}</span>
                              )}
                              {project.team_name && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">Team: {project.team_name}</span>
                              )}
                              {project.submitted_at && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  Submitted {new Date(project.submitted_at).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                            {project.tech_stack && Array.isArray(project.tech_stack) && project.tech_stack.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-3">
                                {project.tech_stack.slice(0, 5).map((tech, idx) => (
                                  <span key={idx} className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-2 py-1 rounded">
                                    {tech.technology}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'requests' && (profile?.role || user?.role) === 'participant' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">Connection Requests</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Manage connection requests from sponsors who want to connect with you.
                </p>
                <ConnectionRequests isParticipant={true} />
              </div>
            )}

            {activeTab === 'teams' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">My Teams</h3>
                {tabLoading.teams ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading teams...</p>
                  </div>
                ) : teams.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">👥</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">You're not part of any teams yet</p>
                    <Link
                      to="/teams"
                      className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F] font-medium"
                    >
                      Browse Teams
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {teams.map((team) => (
                      <Link
                        key={team.id}
                        to={`/teams/${team.id}`}
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{team.name}</h4>
                              {team.role === 'lead' && (
                                <span className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 px-2 py-1 rounded">Leader</span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">{team.description}</p>
                            <div className="flex items-center gap-4 mt-3">
                              {team.hackathon_name && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">Hackathon: {team.hackathon_name}</span>
                              )}
                              <span className="text-xs text-gray-500 dark:text-gray-400">{team.member_count || 0} members</span>
                              {team.max_size && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">Max: {team.max_size}</span>
                              )}
                            </div>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sessions' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">Mentoring Sessions</h3>
                {tabLoading.sessions ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] dark:border-[#0bb8d4] border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading sessions...</p>
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">💬</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No mentoring sessions yet</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm">Sessions will appear here once they are scheduled.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{session.title}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                session.status === 'scheduled' 
                                  ? 'bg-[#E6F7FA] dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' 
                                  : session.status === 'in_progress'
                                  ? 'bg-[#0BB3D1] dark:bg-[#0bb8d4] text-white'
                                  : session.status === 'completed'
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                              }`}>
                                {session.status}
                              </span>
                            </div>
                            {session.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">{session.description}</p>
                            )}
                            <div className="flex items-center gap-4 mt-3">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                Team: {session.team.name}
                              </span>
                              {session.project && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  Project: {session.project.name}
                                </span>
                              )}
                              {session.scheduledAt && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {new Date(session.scheduledAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                    hour: 'numeric',
                                    minute: '2-digit'
                                  })}
                                </span>
                              )}
                              {session.durationMinutes && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {session.durationMinutes} min
                                </span>
                              )}
                            </div>
                            {session.meetingLink && (
                              <a 
                                href={session.meetingLink} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-block mt-3 bg-[#0999B3] dark:bg-[#0999B3] text-white px-4 py-2 rounded text-sm hover:bg-[#077A8F] dark:hover:bg-[#077A8F]"
                              >
                                Join Session
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'assignedTeams' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">Assigned Teams</h3>
                {tabLoading.assignedTeams ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] dark:border-[#0bb8d4] border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading teams...</p>
                  </div>
                ) : assignedTeams.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">👥</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No teams assigned yet</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm">Teams will appear here once you are assigned as a mentor.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {assignedTeams.map((assignment) => (
                      <Link
                        key={assignment.assignmentId}
                        to={`/teams/${assignment.team.id}`}
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{assignment.team.name}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                assignment.status === 'active' 
                                  ? 'bg-[#E6F7FA] dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0bb8d4]' 
                                  : assignment.status === 'completed'
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                              }`}>
                                {assignment.status}
                              </span>
                            </div>
                            {assignment.team.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">{assignment.team.description}</p>
                            )}
                            <div className="flex items-center gap-4 mt-3">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                Hackathon: {assignment.hackathon.name}
                              </span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {assignment.team.memberCount || 0} members
                              </span>
                              {assignment.project && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  Project: {assignment.project.name}
                                </span>
                              )}
                              {assignment.assignedAt && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  Assigned {new Date(assignment.assignedAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sponsorships' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">My Sponsorships</h3>
                {tabLoading.sponsorships ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading sponsorships...</p>
                  </div>
                ) : sponsorships.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">💼</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No sponsorships yet</p>
                    <Link
                      to="/sponsor/request"
                      className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F] font-medium"
                    >
                      Request Sponsorship
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sponsorships.map((sponsorship) => (
                      <Link
                        key={sponsorship.id}
                        to={`/hackathons/${sponsorship.hackathon_id}`}
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{sponsorship.hackathon_name}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                sponsorship.status === 'approved' || sponsorship.status === 'active' 
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                                  : sponsorship.status === 'pending'
                                  ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                              }`}>
                                {sponsorship.status}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 mt-3 text-sm text-gray-600 dark:text-gray-300">
                              <span>💰 Tier: {sponsorship.tier_name || 'N/A'}</span>
                              <span>💵 Amount: ${parseFloat(sponsorship.amount || 0).toLocaleString()}</span>
                              {sponsorship.sponsored_at && (
                                <span>📅 {new Date(sponsorship.sponsored_at).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'advertisements' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">My Advertisements</h3>
                {tabLoading.advertisements ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading advertisements...</p>
                  </div>
                ) : advertisements.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">📢</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No advertisements created yet</p>
                    <Link
                      to="/sponsor/advertisements"
                      className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F] font-medium"
                    >
                      Create Advertisement
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {advertisements.map((ad) => (
                      <Link
                        key={ad.id}
                        to="/sponsor/advertisements"
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{ad.title}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                ad.status === 'active' 
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                              }`}>
                                {ad.status}
                              </span>
                            </div>
                            {ad.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">{ad.description}</p>
                            )}
                            <div className="flex items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
                              <span>Type: {ad.ad_type || 'N/A'}</span>
                              {ad.created_at && (
                                <span>📅 {new Date(ad.created_at).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sponsorParticipants' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">Participants & Teams</h3>
                {tabLoading.sponsorParticipants ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading participants and teams...</p>
                  </div>
                ) : sponsorParticipants.length === 0 && sponsorTeams.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">👥</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No participants or teams found</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm">Participants and teams from your sponsored hackathons will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {sponsorParticipants.length > 0 && (
                      <div>
                        <h4 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">Participants ({sponsorParticipants.length})</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                          {sponsorParticipants.slice(0, 6).map((participant) => (
                            <div key={participant.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                                  <span className="text-blue-600 dark:text-blue-300 font-semibold">
                                    {participant.username?.charAt(0).toUpperCase() || 'U'}
                                  </span>
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900 dark:text-white">{participant.username}</p>
                                  {participant.email && (
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{participant.email}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {sponsorTeams.length > 0 && (
                      <div>
                        <h4 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">Teams ({sponsorTeams.length})</h4>
                        <div className="space-y-4">
                          {sponsorTeams.slice(0, 5).map((team) => (
                            <Link
                              key={team.id}
                              to={`/teams/${team.id}`}
                              className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-4 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h5 className="font-semibold text-gray-900 dark:text-white">{team.name}</h5>
                                  {team.description && (
                                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-1">{team.description}</p>
                                  )}
                                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                                    {team.hackathon_name && <span>Hackathon: {team.hackathon_name}</span>}
                                    <span>{team.member_count || 0} members</span>
                                  </div>
                                </div>
                                <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'organizers' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">Pending Organizers</h3>
                {tabLoading.organizers ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-red-600 dark:border-red-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading organizers...</p>
                  </div>
                ) : organizers.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">✅</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No pending organizers</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">All organizer requests have been processed.</p>
                    <Link
                      to="/admin/organizers/pending"
                      className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F] font-medium"
                    >
                      View Pending Organizers
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {organizers.slice(0, 10).map((organizer) => (
                      <Link
                        key={organizer.id}
                        to="/admin/organizers/pending"
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-4 sm:p-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3] rounded-full flex items-center justify-center text-white font-semibold overflow-hidden shrink-0">
                              {organizer.profile_picture_url ? (
                                <img
                                  src={getImageUrl(organizer.profile_picture_url)}
                                  alt={organizer.username}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-xs sm:text-sm">{organizer.username?.substring(0, 2).toUpperCase() || 'OR'}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">
                                  {organizer.username}
                                </h4>
                                <span className="px-2 py-0.5 sm:py-1 text-xs font-medium rounded-full shrink-0 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                                  Pending
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">{organizer.email}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Registered: {new Date(organizer.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                    {organizers.length > 10 && (
                      <div className="text-center pt-4">
                        <Link
                          to="/admin/organizers/pending"
                          className="text-[#0999B3] dark:text-[#0bb8d4] hover:text-[#077A8F] dark:hover:text-[#066a82] font-medium text-sm sm:text-base"
                        >
                          View All {organizers.length} Pending Organizers →
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'activity' && (
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white">Recent Activity</h3>
                {tabLoading.activity ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent mx-auto"></div>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">Loading activity...</p>
                  </div>
                ) : activity.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl text-gray-400 dark:text-gray-500">📊</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400">No recent activity to show</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activity.map((item, index) => (
                      <Link
                        key={index}
                        to={item.link}
                        className="block bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-4 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-full bg-[#E6F7FA] dark:bg-[#0999B3]/20 flex items-center justify-center flex-shrink-0">
                            {item.type === 'hackathon_registration' && <span className="text-lg">🏆</span>}
                            {item.type === 'hackathon_created' && <span className="text-lg">🎯</span>}
                            {item.type === 'hackathon_assigned' && <span className="text-lg">⚖️</span>}
                            {item.type === 'team_joined' && <span className="text-lg">👥</span>}
                            {item.type === 'project_submitted' && <span className="text-lg">💻</span>}
                            {item.type === 'team_assigned' && <span className="text-lg">👥</span>}
                            {item.type === 'session_scheduled' && <span className="text-lg">📅</span>}
                            {item.type === 'session_completed' && <span className="text-lg">✅</span>}
                            {item.type === 'session_in_progress' && <span className="text-lg">💬</span>}
                            {item.type === 'sponsorship_requested' && <span className="text-lg">💼</span>}
                            {item.type === 'advertisement_created' && <span className="text-lg">📢</span>}
                            {item.type === 'organizer_approved' && <span className="text-lg">✅</span>}
                            {item.type === 'organizer_rejected' && <span className="text-lg">❌</span>}
                          </div>
                          <div className="flex-1">
                            <p className="text-gray-900 dark:text-white font-medium">{item.title}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                              {new Date(item.date).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Account Settings */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md dark:shadow-gray-900/50 p-4 sm:p-6 lg:p-8">
          <h3 className="text-lg sm:text-xl font-semibold mb-4 sm:mb-6 text-gray-900 dark:text-white">Account Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <h4 className="font-semibold mb-3 text-gray-900 dark:text-white">Profile Information</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">Update your personal information and bio</p>
              <Link
                to="/profile/edit"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm"
              >
                Edit Profile →
              </Link>
            </div>

            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <h4 className="font-semibold mb-3 text-gray-900 dark:text-white">Security</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">Change your password and security settings</p>
              <Link
                to="/profile/change-password"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm"
              >
                Change Password →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}