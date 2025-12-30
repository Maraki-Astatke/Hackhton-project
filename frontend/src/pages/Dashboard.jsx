// src/pages/Dashboard.jsx - UPDATED WITH SEPARATE LANDING PAGE
import { useState, useEffect } from 'react';
import { hackathonAPI, teamAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

// Import role-based dashboard components
import ParticipantDashboard from '../components/dashboards/ParticipantDashboard';
import OrganizerDashboard from '../components/dashboards/OrganizerDashboard';
import JudgeDashboard from '../components/dashboards/JudgeDashboard';
import MentorDashboard from '../components/dashboards/MentorDashboard';
import SponsorDashboard from '../components/dashboards/SponsorDashboard';
import AdminDashboard from '../components/dashboards/AdminDashboard';
import LandingPage from '../components/dashboards/LandingPage';

export default function Dashboard() {
  const { user, isParticipant, isOrganizer, isJudge, isMentor, isSponsor, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading for better UX
    const timer = setTimeout(() => {
      setLoading(false);
    }, 500);
    
    return () => clearTimeout(timer);
  }, []);

  // Show loading spinner
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  // Show landing page for non-authenticated users
  if (!user) {
    return <LandingPage />;
  }

  // For logged-in users, show role-based dashboards
  if (isAdmin) {
    return <AdminDashboard />;
  } else if (isOrganizer) {
    return <OrganizerDashboard />;
  } else if (isJudge) {
    return <JudgeDashboard />;
  } else if (isMentor) {
    return <MentorDashboard />;
  } else if (isSponsor) {
    return <SponsorDashboard />;
  } else {
    // Only logged-in participants see the participant dashboard
    return <ParticipantDashboard />;
  }
}