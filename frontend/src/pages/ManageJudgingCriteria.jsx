import { useState, useEffect } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { judgingAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ManageJudgingCriteria() {
  const { hackathonId } = useParams();
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(hackathonId ? parseInt(hackathonId) : null);
  const [criteria, setCriteria] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    weight: '1.0',
    max_score: '10'
  });

  useEffect(() => {
    if (!isOrganizer) {
      navigate('/dashboard');
      return;
    }
    loadHackathons();
  }, [isOrganizer, navigate]);

  useEffect(() => {
    if (selectedHackathon) {
      loadCriteria();
    }
  }, [selectedHackathon]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getMyHackathons();
      setHackathons(response.data.hackathons || []);
      if (response.data.hackathons && response.data.hackathons.length > 0 && !selectedHackathon) {
        setSelectedHackathon(response.data.hackathons[0].id);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      setError('Failed to load hackathons');
    }
  };

  const loadCriteria = async () => {
    if (!selectedHackathon) return;
    try {
      setLoading(true);
      setError('');
      const response = await judgingAPI.getHackathonCriteria(selectedHackathon);
      setCriteria(response.data.criteria || []);
    } catch (error) {
      console.error('Failed to load criteria:', error);
      setError('Failed to load judging criteria');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      weight: '1.0',
      max_score: '10'
    });
    setShowAddForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        // Update existing criterion
        await judgingAPI.updateJudgingCriterion(editingId, {
          name: formData.name,
          description: formData.description,
          weight: parseFloat(formData.weight),
          max_score: parseInt(formData.max_score)
        });
        setSuccess('Criterion updated successfully!');
      } else {
        // Create new criterion
        await judgingAPI.createJudgingCriterion({
          hackathon_id: selectedHackathon,
          name: formData.name,
          description: formData.description,
          weight: parseFloat(formData.weight),
          max_score: parseInt(formData.max_score)
        });
        setSuccess('Criterion created successfully!');
      }
      
      resetForm();
      await loadCriteria();
    } catch (error) {
      console.error('Failed to save criterion:', error);
      setError(error.response?.data?.message || 'Failed to save criterion');
    }
  };

  const handleEdit = (criterion) => {
    setFormData({
      name: criterion.name,
      description: criterion.description || '',
      weight: criterion.weight?.toString() || '1.0',
      max_score: criterion.max_score?.toString() || '10'
    });
    setEditingId(criterion.id);
    setShowAddForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this criterion? This action cannot be undone.')) {
      return;
    }

    try {
      await judgingAPI.deleteJudgingCriterion(id);
      setSuccess('Criterion deleted successfully!');
      await loadCriteria();
    } catch (error) {
      console.error('Failed to delete criterion:', error);
      setError(error.response?.data?.message || 'Failed to delete criterion');
    }
  };

  if (!isOrganizer) {
    return null;
  }

  const selectedHackathonData = hackathons.find(h => h.id === selectedHackathon);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Link to="/dashboard" className="text-[#0999B3] dark:text-[#0AB3D0] hover:text-[#077A8F] dark:hover:text-[#08819A] font-medium mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Manage Judging Criteria</h1>
          <p className="text-gray-600 dark:text-gray-400">Define the criteria judges will use to evaluate projects</p>
        </div>

        {/* Hackathon Selector */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <label htmlFor="hackathon" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Hackathon
          </label>
          <select
            id="hackathon"
            value={selectedHackathon || ''}
            onChange={(e) => {
              setSelectedHackathon(parseInt(e.target.value));
              resetForm();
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

        {/* Messages */}
        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
            {success}
          </div>
        )}

        {selectedHackathon && (
          <>
            {/* Add/Edit Form */}
            {showAddForm && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  {editingId ? 'Edit Criterion' : 'Add New Criterion'}
                </h2>
                <form onSubmit={handleSubmit}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Criterion Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
                        placeholder="e.g., Innovation, Technical Implementation, Design"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
                        placeholder="Describe what judges should evaluate for this criterion..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Weight *
                        </label>
                        <input
                          type="number"
                          name="weight"
                          value={formData.weight}
                          onChange={handleInputChange}
                          required
                          min="0"
                          step="0.1"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
                          placeholder="1.0"
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Higher weight = more important in final score</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Max Score *
                        </label>
                        <input
                          type="number"
                          name="max_score"
                          value={formData.max_score}
                          onChange={handleInputChange}
                          required
                          min="1"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3]"
                          placeholder="10"
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Maximum score judges can give</p>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-3">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#0999B3] text-white rounded-md hover:bg-[#077A8F]"
                      >
                        {editingId ? 'Update Criterion' : 'Add Criterion'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* Criteria List */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Judging Criteria
                  {selectedHackathonData && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                      for {selectedHackathonData.name}
                    </span>
                  )}
                </h2>
                {!showAddForm && (
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="px-4 py-2 bg-[#0999B3] text-white rounded-md hover:bg-[#077A8F]"
                  >
                    + Add Criterion
                  </button>
                )}
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0999B3] border-t-transparent"></div>
                </div>
              ) : criteria.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl text-gray-400">📋</span>
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 mb-4">No judging criteria defined yet</p>
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="px-4 py-2 bg-[#0999B3] text-white rounded-md hover:bg-[#077A8F]"
                  >
                    Add First Criterion
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {criteria.map((criterion) => (
                    <div
                      key={criterion.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                            {criterion.name}
                          </h3>
                          {criterion.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{criterion.description}</p>
                          )}
                          <div className="flex space-x-4 text-sm text-gray-500 dark:text-gray-400">
                            <span>Weight: <span className="font-medium text-gray-700 dark:text-gray-300">{parseFloat(criterion.weight || 1.0).toFixed(2)}</span></span>
                            <span>Max Score: <span className="font-medium text-gray-700 dark:text-gray-300">{criterion.max_score || 10}</span></span>
                          </div>
                        </div>
                        <div className="flex space-x-2 ml-4">
                          <button
                            onClick={() => handleEdit(criterion)}
                            className="px-3 py-1 text-sm bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded hover:bg-[#0999B3]/20 dark:hover:bg-[#0999B3]/30"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(criterion.id)}
                            className="px-3 py-1 text-sm bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded hover:bg-[#0999B3]/20 dark:hover:bg-[#0999B3]/30"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

