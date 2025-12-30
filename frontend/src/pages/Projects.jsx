// src/pages/Projects.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { projectAPI, hackathonAPI, teamAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function Projects() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [hackathonFilter, setHackathonFilter] = useState('all');
  const [techFilter, setTechFilter] = useState('all');
  const [hackathons, setHackathons] = useState([]);
  const [technologies, setTechnologies] = useState([]);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [userTeams, setUserTeams] = useState([]);
  const [loadingTeams, setLoadingTeams] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadProjectsData();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    filterProjects();
  }, [projects, searchTerm, hackathonFilter, techFilter]);

  const loadProjectsData = async () => {
    try {
      // Load hackathons first
      const hackathonsResponse = await hackathonAPI.getAll();
      const hackathonsData = hackathonsResponse.data.hackathons || [];
      setHackathons(hackathonsData);

      // Fetch projects for each hackathon and combine them
      const allProjects = [];
      const projectsPromises = hackathonsData.map(async (hackathon) => {
        try {
          const response = await projectAPI.getAll({ hackathon_id: hackathon.id, limit: 100 });
          const hackathonProjects = (response.data.projects || []).map(project => ({
            ...project,
            hackathon_name: hackathon.name,
            // Ensure tech_stack is an array (handle null/empty cases)
            tech_stack: project.tech_stack && Array.isArray(project.tech_stack) 
              ? project.tech_stack.filter(tech => tech.technology) // Filter out nulls
              : []
          }));
          return hackathonProjects;
        } catch (error) {
          console.error(`Failed to load projects for hackathon ${hackathon.id}:`, error);
          return [];
        }
      });

      const projectsArrays = await Promise.all(projectsPromises);
      const combinedProjects = projectsArrays.flat();
      
      setProjects(combinedProjects);

      // Extract unique technologies from all projects
      const allTechnologies = [...new Set(
        combinedProjects.flatMap(project => 
          (project.tech_stack || [])
            .map(tech => tech.technology)
            .filter(Boolean) // Remove null/undefined
        )
      )].sort();
      
      setTechnologies(allTechnologies);
    } catch (error) {
      console.error('Failed to load projects:', error);
      setProjects([]);
      setHackathons([]);
      setTechnologies([]);
    } finally {
      setLoading(false);
    }
  };

  const filterProjects = () => {
    let filtered = projects;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(project =>
        project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.team_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Hackathon filter
    if (hackathonFilter !== 'all') {
      filtered = filtered.filter(project => project.hackathon_id.toString() === hackathonFilter);
    }

    // Technology filter
    if (techFilter !== 'all') {
      filtered = filtered.filter(project => 
        project.tech_stack && 
        project.tech_stack.some(tech => tech && tech.technology === techFilter)
      );
    }

    setFilteredProjects(filtered);
  };

  const getTechCategoryColor = (category) => {
    const colors = {
      frontend: 'bg-[#0999B3]/20 text-[#0999B3]',
      backend: 'bg-[#0999B3]/20 text-[#0999B3]',
      database: 'bg-[#0999B3]/20 text-[#0999B3]',
      framework: 'bg-[#0999B3]/20 text-[#0999B3]',
      language: 'bg-[#0999B3]/20 text-[#0999B3]',
      tool: 'bg-[#0999B3]/20 text-[#0999B3]'
    };
    return colors[category] || 'bg-[#0999B3]/20 text-[#0999B3]';
  };

  const handleSubmitProject = async () => {
    try {
      setLoadingTeams(true);
      // Check if user has teams
      const teamsResponse = await teamAPI.getMyTeams();
      const teams = teamsResponse.data.teams || [];

      if (teams.length === 0) {
        // No teams - navigate to teams page to create/join one
        if (window.confirm('You need to be part of a team to submit a project. Would you like to browse teams or create one?')) {
          navigate('/teams');
        }
        return;
      }

      if (teams.length === 1) {
        // Single team - navigate directly to team detail page
        navigate(`/teams/${teams[0].id}`);
        return;
      }

      // Multiple teams - show modal to select
      setUserTeams(teams);
      setShowTeamModal(true);
    } catch (error) {
      console.error('Failed to check teams:', error);
      alert('Failed to load your teams. Please try again.');
    } finally {
      setLoadingTeams(false);
    }
  };

  const handleSelectTeam = (teamId) => {
    setShowTeamModal(false);
    navigate(`/teams/${teamId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Explore Projects</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Discover amazing projects built by talented developers during hackathons
          </p>
        </div>

        {/* Statistics Section */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
            <div className="text-2xl font-bold text-[#0999B3] mb-2">{projects.length}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Projects</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
            <div className="text-2xl font-bold text-[#0999B3] mb-2">
              {projects.filter(p => p.average_score).length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Evaluated Projects</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
            <div className="text-2xl font-bold text-[#0999B3] mb-2">
              {[...new Set(projects.flatMap(p => (p.tech_stack || []).map(t => t.technology).filter(Boolean)))].length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Technologies Used</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
            <div className="text-2xl font-bold text-[#0999B3] mb-2">
              {[...new Set(projects.map(p => p.team_name).filter(Boolean))].length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Participating Teams</div>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search Input */}
            <div className="md:col-span-2">
              <input
                type="text"
                placeholder="Search projects by title, description, or team..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              />
            </div>
            
            {/* Hackathon Filter */}
            <div>
              <select
                value={hackathonFilter}
                onChange={(e) => setHackathonFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              >
                <option value="all">All Hackathons</option>
                {hackathons.map(hackathon => (
                  <option key={hackathon.id} value={hackathon.id}>
                    {hackathon.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Technology Filter */}
            <div>
              <select
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              >
                <option value="all">All Technologies</option>
                {technologies.map(tech => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-4 flex justify-between items-center">
          <p className="text-gray-600 dark:text-gray-400">
            Showing {filteredProjects.length} of {projects.length} projects
          </p>
          <div className="flex space-x-2">
            <button className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800 dark:text-white text-sm">
              Sort by: Newest
            </button>
          </div>
        </div>

        {/* Projects Grid */}
        {filteredProjects.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">💻</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No projects found</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {projects.length === 0 
                ? "No projects have been submitted yet. Check back after hackathons!"
                : "Try adjusting your search or filters."
              }
            </p>
            <Link 
              to="/hackathons"
              className="bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#087692] font-medium"
            >
              Explore Hackathons
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredProjects.map((project) => (
              <div key={project.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
                <div className="p-6">
                  {/* Project Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{project.title}</h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                        <span>by {project.team_name}</span>
                        <span>•</span>
                        <span>{project.hackathon_name}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {project.average_score && (
                        <div className="text-right">
                          <div className="text-sm font-semibold text-[#0999B3]">
                            {project.average_score}%
                          </div>
                          <div className="text-xs text-gray-500">
                            {project.evaluation_count} evaluations
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-3">
                    {project.description}
                  </p>

                  {/* Tech Stack */}
                  {project.tech_stack && project.tech_stack.length > 0 && (
                    <div className="mb-4">
                      <div className="flex flex-wrap gap-2">
                        {project.tech_stack.slice(0, 4).map((tech, index) => (
                          <span
                            key={index}
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getTechCategoryColor(tech.category || 'other')}`}
                          >
                            {tech.technology}
                          </span>
                        ))}
                        {project.tech_stack.length > 4 && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-600">
                            +{project.tech_stack.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Project Details */}
                  <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-300 mb-4">
                    <div className="flex items-center">
                      <span className="w-5 mr-2">📅</span>
                      <span>{project.submitted_at ? new Date(project.submitted_at).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="w-5 mr-2">⚡</span>
                      <span className="capitalize">{project.status}</span>
                    </div>
                  </div>

                  {/* Links and Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex space-x-3">
                      <a
                        href={project.repo_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                      >
                        <span>📁</span>
                        <span>Code</span>
                      </a>
                      {project.demo_video_link && (
                        <a
                          href={project.demo_video_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                        >
                          <span>🎥</span>
                          <span>Demo</span>
                        </a>
                      )}
                    </div>
                    
                    <div className="flex space-x-2">
                      <Link
                        to={`/projects/${project.id}`}
                        className="bg-[#0999B3] text-white px-4 py-2 rounded hover:bg-[#087692] transition-colors text-sm font-medium"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Project Submission CTA */}
        <div className="mt-12 bg-gradient-to-r from-[#0999B3] to-[#087692] rounded-lg shadow-md p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Have a Project to Share?</h2>
          <p className="text-white/90 mb-6 text-lg">
            Submit your hackathon project to showcase your work and get feedback from the community.
          </p>
          <button 
            onClick={handleSubmitProject}
            disabled={loadingTeams}
            className="bg-white dark:bg-gray-800 text-[#0999B3] py-3 px-8 rounded-lg hover:bg-[#0999B3]/10 dark:hover:bg-gray-700 font-semibold text-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingTeams ? 'Loading...' : 'Submit Your Project'}
          </button>
        </div>
      </div>

      {/* Team Selection Modal */}
      {showTeamModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Select a Team</h2>
                <button
                  onClick={() => setShowTeamModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                You're part of {userTeams.length} teams. Select a team to submit a project.
              </p>
            </div>
            
            <div className="p-6">
              <div className="space-y-4">
                {userTeams.map((team) => (
                  <div
                    key={team.id}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] hover:shadow-md transition-all cursor-pointer"
                    onClick={() => handleSelectTeam(team.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{team.name}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                          <span className="flex items-center">
                            <span className="mr-1">🏆</span>
                            {team.hackathon_name || 'Hackathon'}
                          </span>
                          <span className="flex items-center">
                            <span className="mr-1">👥</span>
                            {team.member_count || 0} member{team.member_count !== 1 ? 's' : ''}
                          </span>
                          <span className="capitalize text-[#0999B3]">
                            {team.role === 'lead' ? 'Team Lead' : 'Member'}
                          </span>
                        </div>
                        {team.description && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">{team.description}</p>
                        )}
                      </div>
                      <div className="ml-4">
                        <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => {
                    setShowTeamModal(false);
                    navigate('/teams');
                  }}
                  className="w-full text-center text-[#0999B3] hover:text-[#087692] font-medium py-2"
                >
                  Browse all teams or create a new one →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}