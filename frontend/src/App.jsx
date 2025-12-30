// src/App.jsx - FINAL WORKING VERSION
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import OAuthCallback from './pages/OAuthCallback';
import Hackathons from './pages/Hackathons';
import HackathonDetail from './pages/HackathonDetail';
import Profile from './pages/Profile';
import EditProfile from './pages/EditProfile';
import ChangePassword from './pages/ChangePassword';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import CreateHackathon from './pages/CreateHackathon';
import ManageJudges from './pages/ManageJudges';
import ManageTeams from './pages/ManageTeams';
import AssignProjects from './pages/AssignProjects';
import OrganizerProjects from './pages/OrganizerProjects';
import MyAssignments from './pages/MyAssignments';
import JudgeAssignedHackathons from './pages/JudgeAssignedHackathons';
import JudgingGuidelines from './pages/JudgingGuidelines';
import DeclareConflicts from './pages/DeclareConflicts';
import ViewResults from './pages/ViewResults';
import Evaluation from './pages/Evaluation';
import ManageJudgingCriteria from './pages/ManageJudgingCriteria';
import OrganizerResults from './pages/OrganizerResults';
import ParticipantResults from './pages/ParticipantResults';
import ParticipantSessions from './pages/ParticipantSessions';
import ParticipantMentorAvailability from './pages/ParticipantMentorAvailability';
import OrganizerConflicts from './pages/OrganizerConflicts';
import OrganizerSponsorships from './pages/OrganizerSponsorships';
import MentorSessions from './pages/MentorSessions';
import MentorTeams from './pages/MentorTeams';
import MentorAssignedHackathons from './pages/MentorAssignedHackathons';
import MentorAvailability from './pages/MentorAvailability';
import MentorResources from './pages/MentorResources';
import MentorResults from './pages/MentorResults';
import ManageMentors from './pages/ManageMentors';
import ManageHackathonMentors from './pages/ManageHackathonMentors';
import Certificates from './pages/Certificates';
import CertificateView from './pages/CertificateView';
import OrganizerCertificates from './pages/OrganizerCertificates';
import MySponsorships from './pages/MySponsorships';
import RequestSponsorship from './pages/RequestSponsorship';
import SponsorPayments from './pages/SponsorPayments';
import SponsorAdvertisements from './pages/SponsorAdvertisements';
import SponsorCompanyProfile from './pages/SponsorCompanyProfile';
import SponsorParticipants from './pages/SponsorParticipants';
import PendingOrganizers from './pages/PendingOrganizers';
import AllOrganizers from './pages/AllOrganizers';
import AdminAdvertisements from './pages/AdminAdvertisements';
import SystemStatistics from './pages/SystemStatistics';
import React from 'react';

// Simple placeholder for role-specific pages
function RolePlaceholder({ role, emoji }) {
  const roleTitles = {
    organizer: { title: "Organizer Tools", desc: "Create and manage hackathons" },
    judge: { title: "Judge Panel", desc: "Evaluate projects and provide scores" },
    mentor: { title: "Mentor Dashboard", desc: "Guide teams and schedule sessions" },
    sponsor: { title: "Sponsor Portal", desc: "Track projects and analytics" }
  };

  const roleInfo = roleTitles[role] || { title: `${role} Dashboard`, desc: "Role-specific features" };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl text-blue-600">{emoji}</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">{roleInfo.title}</h2>
          <p className="text-gray-600 max-w-md mx-auto mb-8">
            {roleInfo.desc} - features coming soon!
          </p>
          <a 
            href="/dashboard"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium"
          >
            Back to Dashboard
          </a>
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const hideHeader = location.pathname === '/login' || location.pathname === '/register';

  return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {!hideHeader && <Header />}
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/oauth-callback" element={<OAuthCallback />} />
            <Route path="/hackathons" element={<Hackathons />} />
            <Route path="/hackathons/:id" element={<HackathonDetail />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />

            {/* Protected routes - all users can access these */}
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/profile/change-password" element={<ChangePassword />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/teams/:id" element={<TeamDetail />} />

            {/* Organizer-only routes */}
            <Route path="/hackathons/create" element={<CreateHackathon />} />
            <Route path="/judges/manage" element={<ManageJudges />} />
            <Route path="/mentors/manage" element={<ManageMentors />} />
            <Route path="/mentors/manage-hackathon" element={<ManageHackathonMentors />} />
            <Route path="/teams/manage" element={<ManageTeams />} />
            <Route path="/judges/assign-projects" element={<AssignProjects />} />
            <Route path="/judges/criteria" element={<ManageJudgingCriteria />} />
            <Route path="/judges/criteria/:hackathonId" element={<ManageJudgingCriteria />} />
            <Route path="/projects/organizer" element={<OrganizerProjects />} />
            <Route path="/projects/organizer/:hackathonId" element={<OrganizerProjects />} />
            <Route path="/organizer/results" element={<OrganizerResults />} />
            <Route path="/organizer/conflicts" element={<OrganizerConflicts />} />
            <Route path="/organizer/certificates" element={<OrganizerCertificates />} />
            <Route path="/organizer/sponsorships" element={<OrganizerSponsorships />} />

            {/* Judge routes */}
            <Route path="/judging/my-hackathons" element={<JudgeAssignedHackathons />} />
            <Route path="/judging/my-assignments" element={<MyAssignments />} />
            <Route path="/judging/evaluations/:id" element={<Evaluation />} />
            <Route path="/judging/guidelines" element={<JudgingGuidelines />} />
            <Route path="/judging/conflicts" element={<DeclareConflicts />} />
            <Route path="/judging/results" element={<ViewResults />} />

            {/* Participant routes */}
            <Route path="/participant/sessions" element={<ParticipantSessions />} />
            <Route path="/participant/mentors/availability" element={<ParticipantMentorAvailability />} />
            <Route path="/participant/results" element={<ParticipantResults />} />
            <Route path="/certificates" element={<Certificates />} />
            <Route path="/certificates/:id/view" element={<CertificateView />} />

            {/* Mentor routes */}
            <Route path="/mentor/hackathons" element={<MentorAssignedHackathons />} />
            <Route path="/mentor/sessions" element={<MentorSessions />} />
            <Route path="/mentor/teams" element={<MentorTeams />} />
            <Route path="/mentor/availability" element={<MentorAvailability />} />
            <Route path="/mentor/resources" element={<MentorResources />} />
            <Route path="/mentor/results" element={<MentorResults />} />

            {/* Sponsor routes */}
            <Route path="/sponsor/sponsorships" element={<MySponsorships />} />
            <Route path="/sponsor/request" element={<RequestSponsorship />} />
            <Route path="/sponsor/payments" element={<SponsorPayments />} />
            <Route path="/sponsor/advertisements" element={<SponsorAdvertisements />} />
            <Route path="/sponsor/profile" element={<SponsorCompanyProfile />} />
            <Route path="/sponsor/participants" element={<SponsorParticipants />} />

            {/* Admin routes */}
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/organizers/pending" element={<PendingOrganizers />} />
            <Route path="/admin/organizers" element={<AllOrganizers />} />
            <Route path="/admin/advertisements" element={<AdminAdvertisements />} />
            <Route path="/admin/statistics" element={<SystemStatistics />} />

            {/* Role-specific feature pages - simple placeholders */}
            <Route path="/organizer/hackathons" element={<RolePlaceholder role="organizer" emoji="🎪" />} />
            <Route path="/judge/assignments" element={<RolePlaceholder role="judge" emoji="⚖️" />} />

            {/* 404 page */}
            <Route path="*" element={
              <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <span className="text-6xl text-gray-400">🔍</span>
                  </div>
                  <h1 className="text-4xl font-bold text-gray-900 mb-4">Page Not Found</h1>
                  <p className="text-gray-600 mb-8">
                    The page you're looking for doesn't exist.
                  </p>
                  <a 
                    href="/" 
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium"
                  >
                    Go Home
                  </a>
                </div>
              </div>
            } />
          </Routes>
        </div>
  );
}

function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <AppContent />
        </Router>
      </NotificationProvider>
    </AuthProvider>
    </ThemeProvider>
  );
}

export default App;