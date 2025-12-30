// services/api.js - COMPLETE WORKING VERSION
import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:3004/api',
});

// Helper function to get full image URL from relative path
export const getImageUrl = (relativePath) => {
  // Return undefined instead of null to avoid empty string in src attribute
  if (!relativePath || typeof relativePath !== 'string' || relativePath.trim() === '') {
    return undefined;
  }
  
  const trimmedPath = relativePath.trim();
  
  // If it's already a full URL (external like Google, GitHub), proxy it through backend
  if (trimmedPath.startsWith('http://') || trimmedPath.startsWith('https://')) {
    // Check if it's an external URL that needs proxying (Google, GitHub, etc.)
    const isExternal = trimmedPath.includes('googleusercontent.com') || 
                      trimmedPath.includes('google.com') ||
                      trimmedPath.includes('github.com') ||
                      trimmedPath.includes('githubusercontent.com');
    
    if (isExternal) {
      // Use backend proxy to bypass CORS
      const backendBaseUrl = API.defaults.baseURL.replace('/api', '');
      return `${backendBaseUrl}/api/users/image/proxy?url=${encodeURIComponent(trimmedPath)}`;
    }
    
    // For other external URLs, return as is
    return trimmedPath;
  }
  
  // Otherwise, construct the full URL using the backend base URL (without /api)
  const backendBaseUrl = API.defaults.baseURL.replace('/api', '');
  const url = `${backendBaseUrl}${trimmedPath}`;
  
  // Ensure we never return an empty string
  return url || undefined;
};

// Helper function to check if URL is from Google (needs special handling)
export const isGoogleImageUrl = (url) => {
  return url && (url.includes('googleusercontent.com') || url.includes('google.com'));
};

// Request interceptor to add auth token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  // Public endpoints that don't require authentication
  const publicEndpoints = ['/auth/', '/sponsors/advertisements/public', '/stats/landing'];
  const isPublicEndpoint = publicEndpoints.some(endpoint => config.url.startsWith(endpoint));
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    // Only warn for non-public endpoints
    if (!isPublicEndpoint) {
      console.warn('API Request made without token:', config.url);
    }
  }
  return config;
});

// Response interceptor for error handling
API.interceptors.response.use(
  (response) => response,
  (error) => {
    // Don't log 403 errors - they're expected for unauthorized access attempts
    // (e.g., non-members trying to view team connection requests)
    if (error.response?.status !== 403) {
      console.error('API Error:', error.response?.data || error.message);
    }
    
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      // Remove invalid token
      localStorage.removeItem('token');
      
      // Only redirect if we're not already on login/register page
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
        // Use setTimeout to avoid navigation during render
        setTimeout(() => {
          window.location.href = '/login';
        }, 100);
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth services
export const authAPI = {
  login: (credentials) => API.post('/auth/login', credentials),
  register: (userData) => API.post('/auth/register', userData),
  getMe: () => API.get('/auth/me'),
  forgotPassword: (email) => API.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => API.post('/auth/reset-password', { token, password }),
};

// Hackathon services
export const hackathonAPI = {
  getAll: (params = {}) => API.get('/hackathons', { params }),
  getById: (id) => API.get(`/hackathons/${id}`),
  create: (data) => API.post('/hackathons', data),
  update: (id, data) => API.put(`/hackathons/${id}`, data),
  delete: (id) => API.delete(`/hackathons/${id}`),
  getMyHackathons: () => API.get('/hackathons/my/hackathons'),
  getParticipants: (hackathonId) => API.get(`/hackathons/${hackathonId}/participants`),
  publish: (id) => API.patch(`/hackathons/${id}/publish`),
  unpublish: (id) => API.patch(`/hackathons/${id}/unpublish`),
  register: (data) => API.post('/hackathons/register', data),
  getMyRegistrations: () => API.get('/hackathons/my/registrations'),
  cancelRegistration: (registrationId) => API.delete(`/hackathons/registrations/${registrationId}`),
};

// Team services - FIXED VERSION (matches what you're calling)
export const teamAPI = {
  // Team creation and listing - FIXED FUNCTION NAMES
  create: (data) => API.post('/teams', data),
  getAll: (params = {}) => API.get('/teams', { params }),
  getOrganizerTeams: (params = {}) => API.get('/teams/organizer', { params }),
  
  // Team management
  getMyTeams: () => API.get('/teams/my-teams'),
  getById: (id) => API.get(`/teams/${id}`),
  joinTeam: (id) => API.post(`/teams/${id}/join`),
  requestToJoin: (id, data) => API.post(`/teams/${id}/request`, data),
  
  // Team management features
  acceptJoinRequest: (teamId, requestId) => API.post(`/teams/${teamId}/requests/${requestId}/accept`),
  rejectJoinRequest: (teamId, requestId) => API.post(`/teams/${teamId}/requests/${requestId}/reject`),
  removeTeamMember: (teamId, userId) => API.delete(`/teams/${teamId}/members/${userId}`),
  leaveTeam: (teamId) => API.post(`/teams/${teamId}/leave`),
  updateTeam: (id, data) => API.put(`/teams/${id}`, data),
  transferLeadership: (teamId, data) => API.post(`/teams/${teamId}/transfer-leadership`, data),
  deleteTeam: (id) => API.delete(`/teams/${id}`),
  // Resources
  getTeamResources: (teamId) => API.get(`/teams/${teamId}/resources`),
  // Connection Requests
  getConnectionRequests: (teamId) => API.get(`/teams/${teamId}/connection-requests`),
  approveConnectionRequest: (teamId, requestId, data) => API.post(`/teams/${teamId}/connection-requests/${requestId}/approve`, data),
  declineConnectionRequest: (teamId, requestId, data) => API.post(`/teams/${teamId}/connection-requests/${requestId}/decline`, data),
};

// Chat services
export const chatAPI = {
  getOrCreateChat: (teamId) => API.get(`/chat/teams/${teamId}/chat`),
  getMessages: (teamId, params = {}) => API.get(`/chat/teams/${teamId}/messages`, { params }),
  sendMessage: (teamId, data) => API.post(`/chat/teams/${teamId}/messages`, data),
  getParticipants: (teamId) => API.get(`/chat/teams/${teamId}/participants`),
  // Sponsor-team chat
  getOrCreateSponsorTeamChat: (teamId) => API.get(`/chat/teams/${teamId}/sponsor-chat`),
  getSponsorTeamMessages: (teamId, params = {}) => API.get(`/chat/teams/${teamId}/sponsor-messages`, { params }),
  sendSponsorTeamMessage: (teamId, data) => API.post(`/chat/teams/${teamId}/sponsor-messages`, data),
};

// User services
export const userAPI = {
  getProfile: (id) => API.get(`/users/${id}`),
  getMyProfile: () => API.get('/users/profile/me'),
  updateProfile: (data) => API.put('/users/profile', data),
  updatePassword: (data) => API.put('/users/password', data),
  uploadProfilePhoto: (file) => {
    const formData = new FormData();
    formData.append('profile_picture', file);
    return API.post('/users/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  searchUsers: (params = {}) => API.get('/users/search', { params }),
  // Connection Requests (for participants)
  getConnectionRequests: () => API.get('/users/connection-requests'),
  approveConnectionRequest: (requestId, data) => API.post(`/users/connection-requests/${requestId}/approve`, data),
  declineConnectionRequest: (requestId, data) => API.post(`/users/connection-requests/${requestId}/decline`, data),
};

// Admin services
// Admin services
export const adminAPI = {
  // Get system statistics
  getStats: () => API.get('/admin/stats'),
  // Get pending organizers
  getPendingOrganizers: () => API.get('/admin/organizers/pending'),
  // Get all organizers (with optional status filter: 'pending', 'approved', or 'all')
  getAllOrganizers: (status = 'all') => API.get('/admin/organizers', { params: { status } }),
  // Approve organizer
  approveOrganizer: (id) => API.post(`/admin/organizers/${id}/approve`),
  // Reject organizer (with optional reason)
  rejectOrganizer: (id, reason) => API.post(`/admin/organizers/${id}/reject`, { reason }),
  // Get system statistics
  getSystemStats: () => API.get('/admin/stats'),
  // Advertisement management
  getAllAdvertisements: (params = {}) => API.get('/admin/advertisements', { params }),
  getAdvertisementStats: () => API.get('/admin/advertisements/stats'),
  approveAdvertisement: (id) => API.post(`/admin/advertisements/${id}/approve`),
  rejectAdvertisement: (id, reason) => API.post(`/admin/advertisements/${id}/reject`, { reason }),
};

export const adminAPI_OLD = {
  getStats: () => API.get('/admin/stats'),
  getPendingOrganizers: () => API.get('/admin/organizers/pending'),
  getAllOrganizers: (status) => API.get('/admin/organizers', { params: { status } }),
  approveOrganizer: (id) => API.post(`/admin/organizers/${id}/approve`),
  rejectOrganizer: (id, data) => API.post(`/admin/organizers/${id}/reject`, data),
};

// Project services
export const projectAPI = {
  getAll: (params = {}) => API.get('/projects', { params }),
  getById: (id) => API.get(`/projects/${id}`),
  create: (data) => API.post('/projects', data),
  update: (id, data) => API.put(`/projects/${id}`, data),
  delete: (id) => API.delete(`/projects/${id}`),
  getMyTeamProject: () => API.get('/projects/team/project'),
};

// Judging services
export const judgingAPI = {
  getAllJudges: () => API.get('/judging/judges'),
  getHackathonJudges: (hackathonId) => API.get(`/judging/hackathons/${hackathonId}/judges`),
  assignJudgeToHackathon: (data) => API.post('/judging/hackathons/assign-judge', data),
  removeJudgeFromHackathon: (hackathonId, judgeId) => API.delete(`/judging/hackathons/${hackathonId}/judges/${judgeId}`),
  assignJudgeToProjects: (data) => API.post('/judging/assignments', data),
  getMyHackathons: () => API.get('/judging/my-hackathons'),
  getMyAssignments: () => API.get('/judging/my-assignments'),
  getMyJudgingCriteria: () => API.get('/judging/criteria'),
  submitEvaluation: (data) => API.post('/judging/evaluations', data),
  getEvaluationDetails: (id) => API.get(`/judging/evaluations/${id}`),
  declareConflict: (data) => API.post('/judging/conflicts', data),
  getHackathonResults: (params) => API.get('/judging/results', { params }),
  getMentorResults: (params) => API.get('/judging/mentor/results', { params }),
  // Organizer criteria management
  getHackathonCriteria: (hackathonId) => API.get(`/judging/hackathons/${hackathonId}/criteria`),
  createJudgingCriterion: (data) => API.post('/judging/criteria', data),
  updateJudgingCriterion: (id, data) => API.put(`/judging/criteria/${id}`, data),
  deleteJudgingCriterion: (id) => API.delete(`/judging/criteria/${id}`),
  // Organizer conflict management
  getConflicts: (params) => API.get('/judging/conflicts', { params }),
  removeConflictAssignment: (evaluationId) => API.delete(`/judging/conflicts/${evaluationId}`)
};

// Mentor services
export const mentorAPI = {
  getStats: () => API.get('/mentors/stats'),
  getMyHackathons: () => API.get('/mentors/hackathons'),
  getUpcomingSessions: (params = {}) => API.get('/mentors/sessions/upcoming', { params }),
  getAllSessions: (params = {}) => API.get('/mentors/sessions', { params }),
  getSessionById: (id) => API.get(`/mentors/sessions/${id}`),
  createSession: (data) => API.post('/mentors/sessions', data),
  updateSession: (id, data) => API.put(`/mentors/sessions/${id}`, data),
  updateSessionStatus: (id, status) => API.patch(`/mentors/sessions/${id}/status`, { status }),
  submitFeedback: (data) => API.post('/mentors/feedback', data),
  getAssignedTeams: (params = {}) => API.get('/mentors/teams', { params }),
  getAvailability: (params = {}) => API.get('/mentors/availability', { params }),
  updateAvailability: (data) => API.put('/mentors/availability', data),
  // Resources
  uploadResource: (formData) => API.post('/mentors/resources', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMyResources: (params = {}) => API.get('/mentors/resources', { params }),
  getResourceRecipients: (id) => API.get(`/mentors/resources/${id}/recipients`),
  deleteResource: (id) => API.delete(`/mentors/resources/${id}`),
};

// Organizer mentor management services
export const organizerMentorAPI = {
  getAllMentors: () => API.get('/organizer/mentors/mentors'),
  getHackathonMentors: (hackathonId) => API.get(`/organizer/mentors/hackathons/${hackathonId}/mentors`),
  assignMentorToHackathon: (data) => API.post('/organizer/mentors/hackathons/assign-mentor', data),
  removeMentorFromHackathon: (hackathonId, mentorId) => API.delete(`/organizer/mentors/hackathons/${hackathonId}/mentors/${mentorId}`),
  getHackathonTeams: (hackathonId) => API.get(`/organizer/mentors/hackathons/${hackathonId}/teams`),
  assignMentorToTeam: (data) => API.post('/organizer/mentors/assignments', data),
  removeMentorFromTeam: (assignmentId) => API.delete(`/organizer/mentors/assignments/${assignmentId}`),
};

// Organizer sponsorship management services
export const organizerSponsorshipAPI = {
  getAllSponsors: () => API.get('/organizer/sponsorships/sponsors'),
  getSponsorshipRequests: (params = {}) => API.get('/organizer/sponsorships/requests', { params }),
  approveSponsorshipRequest: (requestId) => API.post(`/organizer/sponsorships/requests/${requestId}/approve`),
  rejectSponsorshipRequest: (requestId) => API.post(`/organizer/sponsorships/requests/${requestId}/reject`),
  addSponsorToHackathon: (data) => API.post('/organizer/sponsorships/add', data),
};

// Organizer advertisement management services
export const organizerAdvertisementAPI = {
  getAllAdvertisements: (params = {}) => API.get('/organizer/advertisements', { params }),
  getAdvertisementStats: () => API.get('/organizer/advertisements/stats'),
  approveAdvertisement: (id) => API.post(`/organizer/advertisements/${id}/approve`),
  rejectAdvertisement: (id, reason) => API.post(`/organizer/advertisements/${id}/reject`, { reason }),
};

// Certificate services
export const certificateAPI = {
  getMyCertificates: () => API.get('/certificates'),
  getCertificateById: (id) => API.get(`/certificates/${id}`),
  getHackathonCertificates: (hackathonId) => API.get(`/certificates/hackathon/${hackathonId}`),
  generateCertificate: (data) => API.post('/certificates', data),
  bulkGenerateCertificates: (data) => API.post('/certificates/bulk', data),
  autoGenerateCertificates: (data) => API.post('/certificates/auto-generate', data),
  verifyCertificate: (certificateNumber) => API.get(`/certificates/verify/${certificateNumber}`),
};

// Sponsor services
export const sponsorAPI = {
  getStats: () => API.get('/sponsors/stats'),
  getMySponsorships: (params = {}) => API.get('/sponsors/sponsorships', { params }),
  requestSponsorship: (data) => API.post('/sponsors/sponsorships/request', data),
  deleteSponsorship: (sponsorshipId) => API.delete(`/sponsors/sponsorships/${sponsorshipId}`),
  getSponsorshipTiers: () => API.get('/sponsors/tiers'),
  getCompanyProfile: () => API.get('/sponsors/profile'),
  updateCompanyProfile: (data) => API.put('/sponsors/profile', data),
  uploadCompanyLogo: (file) => {
    const formData = new FormData();
    formData.append('logo', file);
    return API.post('/sponsors/profile/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  getMyAdvertisements: (params = {}) => API.get('/sponsors/advertisements', { params }),
  getPublicAdvertisements: (params = {}) => API.get('/sponsors/advertisements/public', { params }),
  createAdvertisement: (formData) => API.post('/sponsors/advertisements', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateAdvertisement: (id, formData) => API.put(`/sponsors/advertisements/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteAdvertisement: (id) => API.delete(`/sponsors/advertisements/${id}`),
  getParticipants: (params = {}) => API.get('/sponsors/participants', { params }),
  getTeams: (params = {}) => API.get('/sponsors/teams', { params }),
  getSponsoredProjects: (params = {}) => API.get('/sponsors/projects', { params }),
  // Connection Requests
  createConnectionRequest: (data) => API.post('/sponsors/connection-requests', data),
  getMyConnectionRequests: (params = {}) => API.get('/sponsors/connection-requests', { params }),
};

// Payment services
export const paymentAPI = {
  getAvailableGateways: () => API.get('/payments/gateways'),
  initiatePayment: (data) => API.post('/payments/initiate', data),
  verifyPayment: (data) => API.post('/payments/verify', data),
  getPaymentHistory: (sponsorshipId) => API.get(`/payments/sponsorship/${sponsorshipId}`),
};

// Participant services
export const participantAPI = {
  getSessions: (params = {}) => API.get('/participants/sessions', { params }),
  getMentorAvailability: (params = {}) => API.get('/participants/mentors/availability', { params }),
};

// Notification services
export const notificationAPI = {
  getAll: (params = {}) => API.get('/notifications', { params }),
  getUnreadCount: () => API.get('/notifications/unread/count'),
  markAsRead: (id) => API.patch(`/notifications/${id}/read`),
  markAllAsRead: () => API.patch('/notifications/read/all'),
  delete: (id) => API.delete(`/notifications/${id}`),
  deleteAllRead: () => API.delete('/notifications/read/all'),
};

// Public stats services (no authentication required)
export const publicStatsAPI = {
  getLandingPageStats: () => API.get('/stats/landing'),
};

export default API;