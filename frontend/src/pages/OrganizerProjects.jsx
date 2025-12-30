import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { projectAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function OrganizerProjects() {
  const { isOrganizer } = useAuth();
  const { hackathonId } = useParams();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(hackathonId ? parseInt(hackathonId) : null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOrganizer) {
      return;
    }
    loadHackathons();
  }, [isOrganizer]);

  useEffect(() => {
    if (selectedHackathon) {
      loadProjects();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getMyHackathons();
      const hackathonsData = response.data.hackathons || [];
      setHackathons(hackathonsData);
      if (hackathonsData.length > 0 && !selectedHackathon) {
        setSelectedHackathon(hackathonsData[0].id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setError('Failed to load hackathons');
    }
  };

  const loadProjects = async () => {
    if (!selectedHackathon) return;
    
    setLoading(true);
    setError('');
    try {
      const response = await projectAPI.getAll({ hackathon_id: selectedHackathon, limit: 1000 });
      setProjects(response.data.projects || []);
    } catch (error) {
      console.error('Failed to load projects:', error);
      setError('Failed to load projects: ' + (error.response?.data?.message || error.message));
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOrganizer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-6">Only organizers can view this page.</p>
          <Link to="/dashboard" className="bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#08819A]">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const selectedHackathonData = hackathons.find(h => h.id === selectedHackathon);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to="/dashboard" className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] font-medium">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">View Projects</h1>
          <p className="text-gray-600 dark:text-gray-400">View all projects submitted to your hackathons</p>
        </div>

        {/* Hackathon Selector */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <label htmlFor="hackathon" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Hackathon
          </label>
          <select
            id="hackathon"
            value={selectedHackathon || ''}
            onChange={(e) => setSelectedHackathon(parseInt(e.target.value))}
            className="w-full md:w-1/2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
          >
            {hackathons.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.status})
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Projects List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Projects
                {selectedHackathonData && (
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                    ({projects.length} project{projects.length !== 1 ? 's' : ''})
                  </span>
                )}
              </h2>
              {selectedHackathon && (
                <Link
                  to={`/judges/assign-projects`}
                  className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] text-sm font-medium"
                >
                  Assign to Judges →
                </Link>
              )}
            </div>

            {projects.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gray-400">💻</span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">No projects submitted yet</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm">
                  Projects will appear here once teams submit them
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => {
                  const evaluationCount = project.evaluation_count || 0;
                  return (
                    <div
                      key={project.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] dark:hover:border-[#0999B3] transition-colors"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2">{project.title}</h3>
                        <span className={`text-xs px-2 py-1 rounded-full ml-2 flex-shrink-0 ${
                          evaluationCount >= 2 
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                        }`}>
                          {evaluationCount} judge{evaluationCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-3 line-clamp-3">{project.description}</p>
                      
                      <div className="space-y-2 mb-3">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          <span className="font-medium">Team:</span> {project.team_name}
                        </div>
                        {project.repo_link && (
                          <div className="text-xs">
                            <a
                              href={project.repo_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A]"
                            >
                              🔗 View Repository
                            </a>
                          </div>
                        )}
                        {project.demo_video_link && (
                          <div className="text-xs">
                            <a
                              href={project.demo_video_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A]"
                            >
                              🎥 View Demo
                            </a>
                          </div>
                        )}
                      </div>

                      {project.tech_stack && project.tech_stack.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {project.tech_stack.slice(0, 4).map((tech, idx) => (
                            <span
                              key={idx}
                              className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded"
                            >
                              {tech.technology}
                            </span>
                          ))}
                          {project.tech_stack.length > 4 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              +{project.tech_stack.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-gray-700">
                        <Link
                          to={`/projects/${project.id}`}
                          className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#08819A] dark:hover:text-[#08819A] text-sm font-medium"
                        >
                          View Details →
                        </Link>
                        {evaluationCount < 2 && (
                          <span className="text-xs text-yellow-600 dark:text-yellow-400">
                            ⚠️ Needs more judges
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

