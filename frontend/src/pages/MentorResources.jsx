import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { mentorAPI } from '../services/api';
import React from 'react';

export default function MentorResources() {
  const { isMentor, loading: authLoading } = useAuth();
  const [resources, setResources] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    hackathon_id: '',
    team_ids: []
  });
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    
    if (!isMentor) {
      setLoading(false);
      return;
    }

    fetchResources();
    fetchHackathons();
  }, [isMentor, authLoading]);

  useEffect(() => {
    if (uploadForm.hackathon_id) {
      fetchTeamsForHackathon(uploadForm.hackathon_id);
    } else {
      setTeams([]);
    }
  }, [uploadForm.hackathon_id]);

  const fetchResources = async () => {
    try {
      const response = await mentorAPI.getMyResources();
      setResources(response.data.resources || []);
    } catch (err) {
      console.error('Error fetching resources:', err);
      setError('Failed to load resources');
    } finally {
      setLoading(false);
    }
  };

  const fetchHackathons = async () => {
    try {
      const response = await mentorAPI.getMyHackathons();
      const hackathonsList = (response.data.hackathons || []).map(h => ({
        id: h.hackathon_id,
        name: h.hackathon_name
      }));
      setHackathons(hackathonsList);
    } catch (err) {
      console.error('Error fetching hackathons:', err);
    }
  };

  const fetchTeamsForHackathon = async (hackathonId) => {
    try {
      const response = await mentorAPI.getAssignedTeams({ 
        status: 'active',
        hackathon_id: hackathonId 
      });
      setTeams((response.data.teams || []).map(assignment => assignment.team));
    } catch (err) {
      console.error('Error fetching teams:', err);
      setTeams([]);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const isPDF = file.type === 'application/pdf';
      const isVideo = file.type.startsWith('video/');
      
      if (!isPDF && !isVideo) {
        setError('Only PDF and video files are allowed');
        return;
      }

      // Validate file size (100MB limit)
      if (file.size > 100 * 1024 * 1024) {
        setError('File size must be less than 100MB');
        return;
      }

      setSelectedFile(file);
      setError(null);
    }
  };

  const handleTeamToggle = (teamId) => {
    setUploadForm(prev => {
      const currentIds = prev.team_ids || [];
      if (currentIds.includes(teamId)) {
        return { ...prev, team_ids: currentIds.filter(id => id !== teamId) };
      } else {
        return { ...prev, team_ids: [...currentIds, teamId] };
      }
    });
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }

    if (!uploadForm.title) {
      setError('Title is required');
      return;
    }

    // Note: If hackathon is selected but no teams, it will be shared with all teams in the hackathon

    try {
      setUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', uploadForm.title);
      if (uploadForm.description) formData.append('description', uploadForm.description);
      if (uploadForm.hackathon_id) formData.append('hackathon_id', uploadForm.hackathon_id);
      if (uploadForm.team_ids.length > 0) {
        formData.append('team_ids', JSON.stringify(uploadForm.team_ids));
      }

      await mentorAPI.uploadResource(formData);
      
      setSuccess('Resource uploaded successfully!');
      setShowUploadModal(false);
      setUploadForm({
        title: '',
        description: '',
        hackathon_id: '',
        team_ids: []
      });
      setSelectedFile(null);
      fetchResources();
      
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error uploading resource:', err);
      setError(err.response?.data?.message || 'Failed to upload resource');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (resourceId) => {
    if (!window.confirm('Are you sure you want to delete this resource?')) {
      return;
    }

    try {
      await mentorAPI.deleteResource(resourceId);
      setSuccess('Resource deleted successfully');
      fetchResources();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error deleting resource:', err);
      setError(err.response?.data?.message || 'Failed to delete resource');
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
      </div>
    );
  }

  if (!isMentor) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <p className="text-red-800 dark:text-red-300">Access denied. Mentor role required.</p>
            <Link to="/dashboard" className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 underline mt-2 inline-block">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Mentor Resources</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Upload and share PDFs and videos with your teams</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowUploadModal(true)}
                className="bg-[#0999B3] text-white px-4 py-2 rounded-lg hover:bg-[#08819A] transition-colors"
              >
                + Upload Resource
              </button>
              <Link
                to="/dashboard"
                className="bg-gray-600 dark:bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="bg-[#0999B3]/10 border border-[#0999B3]/30 rounded-lg p-4 mb-6">
            <p className="text-[#0999B3]">{success}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        )}

        {/* Resources List */}
        {!loading && (
          <>
            {resources.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-4xl text-gray-400 dark:text-gray-500">📁</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Resources Yet</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">Upload your first resource to share with your teams</p>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="bg-[#0999B3] dark:bg-[#0BB3D1] text-white px-6 py-2 rounded-lg hover:bg-[#08819A] dark:hover:bg-[#0999B3] transition-colors"
                >
                  Upload Resource
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {resources.map((resource) => (
                  <div
                    key={resource.id}
                    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-2xl">
                            {resource.fileType === 'pdf' ? '📄' : '🎥'}
                          </span>
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{resource.title}</h3>
                        </div>
                        {resource.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">{resource.description}</p>
                        )}
                        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                          <p>File: {resource.fileName}</p>
                          <p>Size: {formatFileSize(resource.fileSize)}</p>
                          <p>Uploaded: {formatDate(resource.createdAt)}</p>
                          {resource.hackathon && (
                            <p>Hackathon: {resource.hackathon.name}</p>
                          )}
                          <p>Shared with {resource.recipientCount} team{resource.recipientCount !== 1 ? 's' : ''}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={getFileUrl(resource.filePath)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-[#0999B3] dark:bg-[#0BB3D1] text-white text-center px-4 py-2 rounded-lg hover:bg-[#08819A] dark:hover:bg-[#0999B3] transition-colors text-sm"
                      >
                        View/Download
                      </a>
                      <button
                        onClick={() => handleDelete(resource.id)}
                        className="bg-red-600 dark:bg-red-700 text-white px-4 py-2 rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Resource</h2>
                  <button
                    onClick={() => {
                      setShowUploadModal(false);
                      setUploadForm({
                        title: '',
                        description: '',
                        hackathon_id: '',
                        team_ids: []
                      });
                      setSelectedFile(null);
                      setError(null);
                    }}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    ✕
                  </button>
                </div>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">File *</label>
                    <input
                      type="file"
                      accept=".pdf,.mp4,.mov,.avi,.mkv,video/*,application/pdf"
                      onChange={handleFileSelect}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                    {selectedFile && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Title *</label>
                    <input
                      type="text"
                      value={uploadForm.title}
                      onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                      placeholder="e.g., React Best Practices Guide"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                    <textarea
                      value={uploadForm.description}
                      onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                      rows={3}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                      placeholder="Brief description of the resource..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hackathon (Optional)</label>
                    <select
                      value={uploadForm.hackathon_id}
                      onChange={(e) => setUploadForm({ ...uploadForm, hackathon_id: e.target.value, team_ids: [] })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">Select Hackathon (Optional)</option>
                      {hackathons.map((hackathon) => (
                        <option key={hackathon.id} value={hackathon.id}>
                          {hackathon.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {uploadForm.hackathon_id && teams.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Select Teams to Share With (Optional)
                      </label>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                        If no teams are selected, the resource will be shared with all teams in this hackathon.
                      </p>
                      <div className="max-h-48 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-3 space-y-2 bg-white dark:bg-gray-700">
                        {teams.map((team) => (
                          <label key={team.id} className="flex items-center space-x-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={uploadForm.team_ids.includes(team.id)}
                              onChange={() => handleTeamToggle(team.id)}
                              className="rounded border-gray-300 dark:border-gray-600 text-[#0999B3] focus:ring-[#0999B3] bg-white dark:bg-gray-700"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">{team.name}</span>
                          </label>
                        ))}
                      </div>
                      {uploadForm.team_ids.length === 0 && (
                        <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                          Will be shared with all {teams.length} team{teams.length !== 1 ? 's' : ''} in this hackathon
                        </p>
                      )}
                    </div>
                  )}
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUploadModal(false);
                        setUploadForm({
                          title: '',
                          description: '',
                          hackathon_id: '',
                          team_ids: []
                        });
                        setSelectedFile(null);
                        setError(null);
                      }}
                      className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                      disabled={uploading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0999B3] dark:bg-[#0BB3D1] text-white rounded-lg hover:bg-[#08819A] dark:hover:bg-[#0999B3]"
                      disabled={uploading}
                    >
                      {uploading ? 'Uploading...' : 'Upload'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
