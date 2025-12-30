// src/pages/SponsorAdvertisements.jsx
import { useState, useEffect } from 'react';
import { sponsorAPI, getImageUrl } from '../services/api';
import SponsorDashboard from '../components/dashboards/SponsorDashboard';
import React from 'react';

export default function SponsorAdvertisements() {
  const [advertisements, setAdvertisements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    target_url: '',
    ad_type: 'banner',
    placement: '',
    start_date: '',
    end_date: '',
    budget: '',
    image: null
  });

  useEffect(() => {
    loadAdvertisements();
  }, [filter]);

  const loadAdvertisements = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await sponsorAPI.getMyAdvertisements(params);
      setAdvertisements(response.data.advertisements || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load advertisements:', err);
      setError(err.response?.data?.message || 'Failed to load advertisements');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        if (key !== 'image' && formData[key]) {
          formDataToSend.append(key, formData[key]);
        }
      });
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }

      await sponsorAPI.createAdvertisement(formDataToSend);
      setShowCreateForm(false);
      resetForm();
      loadAdvertisements();
    } catch (err) {
      console.error('Failed to create advertisement:', err);
      setError(err.response?.data?.message || 'Failed to create advertisement');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        if (key !== 'image' && formData[key]) {
          formDataToSend.append(key, formData[key]);
        }
      });
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }

      await sponsorAPI.updateAdvertisement(editing.id, formDataToSend);
      setEditing(null);
      resetForm();
      loadAdvertisements();
    } catch (err) {
      console.error('Failed to update advertisement:', err);
      setError(err.response?.data?.message || 'Failed to update advertisement');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this advertisement?')) {
      return;
    }

    try {
      await sponsorAPI.deleteAdvertisement(id);
      loadAdvertisements();
    } catch (err) {
      console.error('Failed to delete advertisement:', err);
      setError(err.response?.data?.message || 'Failed to delete advertisement');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      target_url: '',
      ad_type: 'banner',
      placement: '',
      start_date: '',
      end_date: '',
      budget: '',
      image: null
    });
  };

  const startEdit = (ad) => {
    setEditing(ad);
    setFormData({
      title: ad.title || '',
      description: ad.description || '',
      target_url: ad.target_url || '',
      ad_type: ad.ad_type || 'banner',
      placement: ad.placement || '',
      start_date: ad.start_date ? ad.start_date.split('T')[0] : '',
      end_date: ad.end_date ? ad.end_date.split('T')[0] : '',
      budget: ad.budget || '',
      image: null
    });
    setShowCreateForm(true);
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      active: 'bg-[#0999B3]/20 text-[#0999B3]',
      paused: 'bg-gray-100 text-gray-800',
      expired: 'bg-[#0999B3]/20 text-[#0999B3]'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <SponsorDashboard>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Advertisements</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Create and manage your advertisements</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setEditing(null);
              setShowCreateForm(true);
            }}
            className="bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077A8F] transition-colors font-medium"
          >
            + Create Advertisement
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-2 border-b border-gray-200 dark:border-gray-700">
          {['all', 'pending', 'active', 'paused', 'expired'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                filter === status
                  ? 'border-[#7C3AED] text-[#7C3AED] dark:text-[#7C3AED]'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-4">
            <p className="text-[#0999B3] dark:text-[#0999B3]">{error}</p>
          </div>
        )}

        {/* Create/Edit Form */}
        {showCreateForm && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {editing ? 'Edit Advertisement' : 'Create New Advertisement'}
            </h2>
            <form onSubmit={editing ? handleUpdate : handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ad Type *</label>
                  <select
                    value={formData.ad_type}
                    onChange={(e) => setFormData({ ...formData, ad_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="banner">Banner</option>
                    <option value="sidebar">Sidebar</option>
                    <option value="popup">Popup</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                  rows="3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Target URL *</label>
                <input
                  type="url"
                  value={formData.target_url}
                  onChange={(e) => setFormData({ ...formData, target_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                  placeholder="https://example.com"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date *</label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Placement</label>
                  <input
                    type="text"
                    value={formData.placement}
                    onChange={(e) => setFormData({ ...formData, placement: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., homepage, hackathon page"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Budget ($) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Image {editing ? '(leave empty to keep current)' : '*'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFormData({ ...formData, image: e.target.files[0] })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#7C3AED] dark:bg-gray-700 dark:text-white"
                  required={!editing}
                />
              </div>

              <div className="flex space-x-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#7C3AED] text-white py-2 px-6 rounded-lg hover:bg-[#6D28D9] transition-colors font-medium"
                >
                  {editing ? 'Update' : 'Create'} Advertisement
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditing(null);
                    resetForm();
                  }}
                  className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] border-t-transparent"></div>
          </div>
        ) : advertisements.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl text-gray-400 dark:text-gray-500">📢</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No advertisements found</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">Create your first advertisement to get started.</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#077A8F] transition-colors font-medium"
            >
              Create Advertisement
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {advertisements.map((ad) => (
              <div
                key={ad.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
              >
                {ad.image_url && (
                  <img
                    src={getImageUrl(ad.image_url)}
                    alt={ad.title}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                  />
                )}
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{ad.title}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    ad.status === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300' :
                    ad.status === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                    ad.status === 'paused' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                    'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                  }`}>
                    {ad.status}
                  </span>
                </div>
                {ad.description && (
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">{ad.description}</p>
                )}
                <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400 mb-4">
                  <div>Type: {ad.ad_type}</div>
                  <div>Budget: ${parseFloat(ad.budget || 0).toLocaleString()}</div>
                  <div>Period: {new Date(ad.start_date).toLocaleDateString()} - {new Date(ad.end_date).toLocaleDateString()}</div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => startEdit(ad)}
                    className="flex-1 bg-[#0999B3] text-white py-2 px-4 rounded-lg hover:bg-[#077A8F] transition-colors text-sm font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(ad.id)}
                    className="px-4 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SponsorDashboard>
  );
}

