// src/pages/ProjectDetail.jsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectAPI, sponsorAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import RequestConnectionModal from '../components/RequestConnectionModal';
import React from 'react';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user, isSponsor } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [connectionRequestStatus, setConnectionRequestStatus] = useState(null); // 'pending', 'approved', 'none'

  useEffect(() => {
    loadProject();
  }, [id]);

  useEffect(() => {
    if (isSponsor && project?.team_id) {
      checkConnectionRequestStatus();
    }
  }, [isSponsor, project?.team_id]);

  const checkConnectionRequestStatus = async () => {
    try {
      const response = await sponsorAPI.getMyConnectionRequests();
      const pendingRequest = response.data.requests?.find(
        req => req.target_type === 'team' && req.target_id === project.team_id && req.status === 'pending'
      );
      const approvedRequest = response.data.requests?.find(
        req => req.target_type === 'team' && req.target_id === project.team_id && req.status === 'approved'
      );
      setConnectionRequestStatus(pendingRequest ? 'pending' : approvedRequest ? 'approved' : 'none');
    } catch (error) {
      console.error('Failed to check connection request status:', error);
    }
  };

  const loadProject = async () => {
    try {
      const response = await projectAPI.getById(id);
      setProject(response.data.project);
    } catch (error) {
      console.error('Failed to load project:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Project Not Found</h1>
          <Link to="/projects" className="text-[#0999B3] hover:text-[#087692]">
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to="/projects" className="text-[#0999B3] hover:text-[#087692] font-medium">
            ← Back to Projects
          </Link>
        </div>

        {/* Project Header */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
          <div className="h-32 bg-gradient-to-b from-[#0999B3] to-[#087692]"></div>
          <div className="px-8 pb-8">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between -mt-16">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.title}</h1>
                <div className="flex flex-wrap items-center gap-4 mt-4">
                  <Link 
                    to={`/hackathons/${project.hackathon_id}`}
                    className="text-[#0999B3] hover:text-[#087692] font-medium"
                  >
                    🏆 {project.hackathon_name}
                  </Link>
                  <Link 
                    to={`/teams/${project.team_id}`}
                    className="text-[#0999B3] hover:text-[#087692] font-medium"
                  >
                    👥 {project.team_name}
                  </Link>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    project.status === 'submitted' ? 'bg-[#0999B3]/20 text-[#0999B3]' :
                    project.status === 'withdrawn' ? 'bg-[#0999B3]/20 text-[#0999B3]' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {project.status?.charAt(0).toUpperCase() + project.status?.slice(1)}
                  </span>
                </div>
              </div>
              {isSponsor && project.team_id && (
                <div className="mt-4">
                  {connectionRequestStatus === 'pending' ? (
                    <div className="inline-flex items-center px-4 py-2 bg-[#0999B3]/10 border border-[#0999B3]/30 rounded-lg">
                      <span className="text-[#0999B3] text-sm">⏳ Connection request pending</span>
                    </div>
                  ) : connectionRequestStatus === 'approved' ? (
                    <div className="inline-flex items-center px-4 py-2 bg-[#0999B3]/10 border border-[#0999B3]/30 rounded-lg">
                      <span className="text-[#0999B3] text-sm">✅ Connection approved - Chat available on team page</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowConnectionModal(true)}
                      className="px-4 py-2 bg-[#7C3AED] text-white rounded-lg hover:bg-[#6D28D9] transition-colors font-medium"
                    >
                      💬 Request to Connect with Team
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-md mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              {['overview', 'tech-stack', 'links'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-6 text-sm font-medium border-b-2 ${
                    activeTab === tab
                      ? 'border-[#0999B3] text-[#0999B3]'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {activeTab === 'overview' && (
              <div>
                <h3 className="text-xl font-semibold mb-4">Project Description</h3>
                <p className="text-gray-700 mb-6 whitespace-pre-wrap">{project.description}</p>
                
                {project.submitted_at && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <p className="text-sm text-gray-500">
                      Submitted on {new Date(project.submitted_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                )}

                {project.evaluation_count !== undefined && (
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div className="bg-[#0999B3]/10 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Evaluations</p>
                      <p className="text-2xl font-bold text-[#0999B3]">{project.evaluation_count || 0}</p>
                    </div>
                    {project.average_score !== undefined && (
                      <div className="bg-[#0999B3]/10 p-4 rounded-lg">
                        <p className="text-sm text-gray-600">Average Score</p>
                        <p className="text-2xl font-bold text-[#0999B3]">
                          {project.average_score ? project.average_score.toFixed(1) : 'N/A'}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'tech-stack' && (
              <div>
                <h3 className="text-xl font-semibold mb-4">Technology Stack</h3>
                {project.tech_stack && project.tech_stack.length > 0 ? (
                  <div className="space-y-4">
                    {['frontend', 'backend', 'database', 'tool', 'other'].map((category) => {
                      const categoryTechs = project.tech_stack.filter(
                        tech => tech.category === category
                      );
                      if (categoryTechs.length === 0) return null;
                      
                      return (
                        <div key={category}>
                          <h4 className="font-medium text-gray-900 mb-2 capitalize">
                            {category === 'other' ? 'Other Technologies' : `${category} Technologies`}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {categoryTechs.map((tech, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-[#0999B3]/20 text-[#0999B3]"
                              >
                                {tech.technology}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500">No technology stack information available.</p>
                )}
              </div>
            )}

            {activeTab === 'links' && (
              <div>
                <h3 className="text-xl font-semibold mb-4">Project Links</h3>
                <div className="space-y-4">
                  {project.repo_link && (
                    <div className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">Repository</h4>
                          <p className="text-sm text-gray-600 break-all">{project.repo_link}</p>
                        </div>
                        <a
                          href={project.repo_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-4 px-4 py-2 bg-gray-900 text-white rounded hover:bg-gray-800 transition-colors"
                        >
                          View Repo
                        </a>
                      </div>
                    </div>
                  )}

                  {project.demo_video_link && (
                    <div className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">Demo Video</h4>
                          <p className="text-sm text-gray-600 break-all">{project.demo_video_link}</p>
                        </div>
                        <a
                          href={project.demo_video_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-4 px-4 py-2 bg-[#0999B3] text-white rounded hover:bg-[#087692] transition-colors"
                        >
                          Watch Video
                        </a>
                      </div>
                    </div>
                  )}

                  {!project.repo_link && !project.demo_video_link && (
                    <p className="text-gray-500">No project links available.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to={`/hackathons/${project.hackathon_id}`}
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center">
              <span className="text-3xl mr-4">🏆</span>
              <div>
                <h3 className="font-semibold text-gray-900">View Hackathon</h3>
                <p className="text-sm text-gray-600">{project.hackathon_name}</p>
              </div>
            </div>
          </Link>

          <Link
            to={`/teams/${project.team_id}`}
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center">
              <span className="text-3xl mr-4">👥</span>
              <div>
                <h3 className="font-semibold text-gray-900">View Team</h3>
                <p className="text-sm text-gray-600">{project.team_name}</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Connection Request Modal */}
      {isSponsor && project?.team_id && (
        <RequestConnectionModal
          isOpen={showConnectionModal}
          onClose={() => setShowConnectionModal(false)}
          targetType="team"
          targetId={project.team_id}
          targetName={project.team_name || 'Team'}
          projectId={project.id}
          onSuccess={() => {
            setConnectionRequestStatus('pending');
            setShowConnectionModal(false);
          }}
        />
      )}
    </div>
  );
}

