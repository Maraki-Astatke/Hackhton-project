import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { judgingAPI, hackathonAPI, projectAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function AssignProjects() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [judges, setJudges] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedJudge, setSelectedJudge] = useState(null);
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [criteria, setCriteria] = useState([]);
  const [criteriaLoading, setCriteriaLoading] = useState(false);

  useEffect(() => {
    if (!isOrganizer) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isOrganizer, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadJudges();
      loadProjects();
      loadCriteria();
    }
  }, [selectedHackathon]);

  // Clear success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getMyHackathons();
      setHackathons(response.data.hackathons || []);
      if (response.data.hackathons && response.data.hackathons.length > 0) {
        setSelectedHackathon(response.data.hackathons[0].id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setError('Failed to load hackathons');
    }
  };

  const loadJudges = async () => {
    if (!selectedHackathon) return;
    try {
      const response = await judgingAPI.getHackathonJudges(selectedHackathon);
      setJudges(response.data?.judges || []);
    } catch (error) {
      console.error('Failed to load judges:', error);
      setJudges([]);
    }
  };

  const loadProjects = async () => {
    if (!selectedHackathon) return;
    try {
      setLoading(true);
      const response = await projectAPI.getAll({ hackathon_id: selectedHackathon, limit: 1000 });
      setProjects(response.data.projects || []);
    } catch (error) {
      console.error('Failed to load projects:', error);
      setError('Failed to load projects');
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCriteria = async () => {
    if (!selectedHackathon) return;
    try {
      setCriteriaLoading(true);
      const response = await judgingAPI.getHackathonCriteria(selectedHackathon);
      setCriteria(response.data.criteria || []);
    } catch (error) {
      console.error('Failed to load criteria:', error);
      setCriteria([]);
    } finally {
      setCriteriaLoading(false);
    }
  };

  const handleProjectToggle = (projectId) => {
    setSelectedProjects(prev => {
      if (prev.includes(projectId)) {
        return prev.filter(id => id !== projectId);
      } else {
        return [...prev, projectId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedProjects.length === projects.length) {
      setSelectedProjects([]);
    } else {
      setSelectedProjects(projects.map(p => p.id));
    }
  };

  const handleAssign = async () => {
    if (!selectedJudge || selectedProjects.length === 0) {
      setError('Please select a judge and at least one project');
      return;
    }

    // Check if criteria exist
    if (criteria.length === 0) {
      setError('Cannot assign projects: This hackathon does not have judging criteria set up. Please set up judging criteria first before assigning projects to judges.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      console.log('📤 Sending assignment request:', {
        judge_id: selectedJudge,
        project_ids: selectedProjects,
        hackathon_id: selectedHackathon
      });

      const response = await judgingAPI.assignJudgeToProjects({
        judge_id: selectedJudge,
        project_ids: selectedProjects,
        hackathon_id: selectedHackathon
      });

      console.log('✅ Assignment response:', response.data);

      // Check for errors in response
      if (response.data.errors && response.data.errors.length > 0) {
        const errorMsg = `Some assignments failed:\n${response.data.errors.join('\n')}`;
        setError(errorMsg);
        console.error('❌ Assignment errors:', response.data.errors);
      }

      if (response.data.summary) {
        const summary = response.data.summary;
        const successMsg = `Successfully assigned ${summary.successful} project(s) to ${summary.judge_email || 'judge'}!`;
        setSuccess(successMsg);
        console.log('✅ Assignment summary:', summary);
      } else {
        setSuccess(`Successfully assigned ${selectedProjects.length} project(s) to judge!`);
      }

      setSelectedProjects([]);
      setSelectedJudge(null);
      
      // Reload projects to show updated assignment counts
      await loadProjects();
    } catch (error) {
      console.error('❌ Failed to assign projects:', error);
      console.error('❌ Error response:', error.response?.data);
      const errorMessage = error.response?.data?.message || 'Failed to assign projects to judge';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOrganizer) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to="/dashboard" className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 font-medium">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Assign Projects to Judges</h1>
          <p className="text-gray-600 dark:text-gray-400">Select projects and assign them to judges for evaluation</p>
        </div>

        {/* Hackathon Selector */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <label htmlFor="hackathon" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Hackathon
          </label>
          <select
            id="hackathon"
            value={selectedHackathon || ''}
            onChange={(e) => {
              setSelectedHackathon(parseInt(e.target.value));
              setSelectedJudge(null);
              setSelectedProjects([]);
            }}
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

        {success && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400 px-4 py-3 rounded">
            {success}
          </div>
        )}

        {/* Criteria Warning */}
        {selectedHackathon && !criteriaLoading && criteria.length === 0 && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 rounded-lg p-6">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <span className="text-3xl">⚠️</span>
              </div>
              <div className="ml-4 flex-1">
                <h3 className="text-lg font-bold text-red-900 dark:text-red-300 mb-2">
                  Judging Criteria Required
                </h3>
                <p className="text-red-800 dark:text-red-300 mb-3">
                  This hackathon does not have judging criteria set up. You must set up judging criteria before assigning projects to judges.
                </p>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-3">
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mb-2">To set up criteria:</p>
                  <ol className="text-sm text-gray-600 dark:text-gray-400 list-decimal list-inside space-y-1">
                    <li>Go to "Judging Criteria" in the sidebar</li>
                    <li>Select this hackathon</li>
                    <li>Add at least one evaluation criterion</li>
                    <li>Then return here to assign projects</li>
                  </ol>
                </div>
                <Link
                  to="/judges/criteria"
                  className="inline-block bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] font-medium transition-colors"
                >
                  Go to Judging Criteria →
                </Link>
              </div>
            </div>
          </div>
        )}

        {selectedHackathon && criteria.length > 0 && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
            ✓ Judging criteria set up ({criteria.length} criterion{criteria.length !== 1 ? 'a' : ''}). You can now assign projects to judges.
          </div>
        )}

        {selectedHackathon && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Judge Selection */}
            <div className="lg:col-span-1 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Select Judge</h2>
              {judges.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400 mb-4">No judges assigned to this hackathon</p>
                  <Link
                    to="/judges/manage"
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium"
                  >
                    Assign Judges First →
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {judges.map((judge) => (
                    <button
                      key={judge.id}
                      onClick={() => {
                        setSelectedJudge(judge.id);
                        setSelectedProjects([]);
                      }}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
                        selectedJudge === judge.id
                          ? 'border-[#0999B3] dark:border-[#0999B3] bg-[#0999B3]/10 dark:bg-[#0999B3]/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3] dark:hover:border-[#0999B3]'
                      }`}
                    >
                      <div className="font-semibold text-gray-900 dark:text-white">{judge.username}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">{judge.email}</div>
                      {judge.assigned_projects_count > 0 && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {judge.assigned_projects_count} project(s) assigned
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Projects Selection */}
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Select Projects
                  {selectedJudge && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                      ({selectedProjects.length} selected)
                    </span>
                  )}
                </h2>
                {projects.length > 0 && (
                  <button
                    onClick={handleSelectAll}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
                  >
                    {selectedProjects.length === projects.length ? 'Deselect All' : 'Select All'}
                  </button>
                )}
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                </div>
              ) : !selectedJudge ? (
                <div className="text-center py-12">
                  <p className="text-gray-500 dark:text-gray-400">Please select a judge first</p>
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500 dark:text-gray-400">No projects submitted for this hackathon yet</p>
                </div>
              ) : (
                <>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {projects.map((project) => {
                      const isSelected = selectedProjects.includes(project.id);
                      const evaluationCount = project.evaluation_count || 0;
                      
                      return (
                        <div
                          key={project.id}
                          onClick={() => handleProjectToggle(project.id)}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                            isSelected
                              ? 'border-[#0999B3] dark:border-[#0999B3] bg-[#0999B3]/10 dark:bg-[#0999B3]/20'
                              : 'border-gray-200 dark:border-gray-700 hover:border-[#0999B3] dark:hover:border-[#0999B3]'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleProjectToggle(project.id)}
                                  className="w-4 h-4 text-[#0999B3] border-gray-300 dark:border-gray-600 rounded focus:ring-[#0999B3]"
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <h3 className="font-semibold text-gray-900 dark:text-white">{project.title}</h3>
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
                                {project.description}
                              </p>
                              <div className="flex items-center gap-4 text-xs">
                                <span className="text-gray-500 dark:text-gray-400">Team: {project.team_name}</span>
                                <span className={`font-medium ${
                                  evaluationCount < 2 
                                    ? 'text-yellow-600 dark:text-yellow-400' 
                                    : evaluationCount >= 7 
                                    ? 'text-blue-600 dark:text-blue-400' 
                                    : 'text-gray-500 dark:text-gray-400'
                                }`}>
                                  {evaluationCount} judge{evaluationCount !== 1 ? 's' : ''} assigned
                                  {evaluationCount < 2 && ' (min: 2)'}
                                  {evaluationCount >= 7 && ' (max: 7)'}
                                </span>
                              </div>
                              {evaluationCount < 2 && (
                                <div className="mt-2 text-xs text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded">
                                  ⚠️ Needs at least 2 judges for fair evaluation
                                </div>
                              )}
                              {evaluationCount >= 7 && (
                                <div className="mt-2 text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                                  ℹ️ Maximum limit reached (7 judges)
                                </div>
                              )}
                              {project.tech_stack && project.tech_stack.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {project.tech_stack.slice(0, 5).map((tech, idx) => (
                                    <span
                                      key={idx}
                                      className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded"
                                    >
                                      {tech.technology}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Assign Button */}
                  <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={handleAssign}
                      disabled={loading || selectedProjects.length === 0 || criteria.length === 0}
                      className="w-full bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#08819A] disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {loading
                        ? 'Assigning...'
                        : criteria.length === 0
                        ? 'Set Up Criteria First'
                        : `Assign ${selectedProjects.length} Project${selectedProjects.length !== 1 ? 's' : ''} to Judge`}
                    </button>
                    {criteria.length === 0 && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-2 text-center">
                        Judging criteria must be set up before assigning projects
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

