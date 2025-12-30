// src/pages/EditProfile.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { userAPI, getImageUrl } from '../services/api';
import React from 'react';

export default function EditProfile() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    bio: '',
    skills: [],
    profile_picture_url: '',
    profile_visibility: 'public'
  });
  const [newSkill, setNewSkill] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (user) {
      loadUserProfile();
    }
  }, [user]);

  const loadUserProfile = async () => {
    try {
      const response = await userAPI.getMyProfile();
      const data = response.data.user || {};
      setFormData({
        username: data.username || user?.username || '',
        email: data.email || user?.email || '',
        bio: data.bio || '',
        skills: Array.isArray(data.skills) ? data.skills : [],
        profile_picture_url: data.profile_picture_url || '',
        profile_visibility: data.profile_visibility || 'public'
      });
      setImageError(false); // Reset image error when loading profile
    } catch (error) {
      console.error('Failed to load profile:', error);
      if (user) {
        setFormData(prev => ({
          ...prev,
          username: user.username || '',
          email: user.email || ''
        }));
      }
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData({
        ...formData,
        skills: [...formData.skills, newSkill.trim()]
      });
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(skill => skill !== skillToRemove)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await userAPI.updateProfile({
        username: formData.username,
        email: formData.email,
        bio: formData.bio,
        skills: formData.skills,
        profile_picture_url: formData.profile_picture_url,
        profile_visibility: formData.profile_visibility
      });

      setSuccess('Profile updated successfully!');
      setTimeout(() => {
        navigate('/profile');
      }, 1500);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Please Log In</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">You need to be logged in to edit your profile.</p>
          <Link to="/login" className="bg-[#0999B3] dark:bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#077A8F] dark:hover:bg-[#077A8F]">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to="/profile" className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 font-medium">
            ← Back to Profile
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md dark:shadow-gray-900/50 p-6 mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Edit Profile</h1>
          <p className="text-gray-600 dark:text-gray-400">Update your personal information and preferences</p>
        </div>

        {/* Edit Form */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md dark:shadow-gray-900/50 p-8">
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

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Username
              </label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
                placeholder="Enter your username"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Username must be unique.</p>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
                placeholder="Enter your email"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Make sure you have access to this email.</p>
            </div>

            {/* Bio */}
            <div>
              <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                rows={4}
                value={formData.bio}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
                placeholder="Tell us about yourself..."
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Brief description for your profile.</p>
            </div>

            {/* Skills */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Skills & Technologies
              </label>
              <div className="flex space-x-2 mb-3">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
                  placeholder="Add a skill (e.g., React, Python, UI/UX)"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 py-2 bg-gray-600 dark:bg-gray-700 text-white rounded-md hover:bg-gray-700 dark:hover:bg-gray-600"
                >
                  Add
                </button>
              </div>
              
              {formData.skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full text-sm"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="ml-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Profile Picture */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Profile Picture
              </label>
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden flex items-center justify-center">
                  {formData.profile_picture_url && !imageError ? (
                    <img
                      src={getImageUrl(formData.profile_picture_url)}
                      alt={formData.username}
                      className="w-16 h-16 object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <span className="text-2xl text-gray-400 dark:text-gray-300">
                      {formData.username?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setPhotoUploading(true);
                      setError('');
                      try {
                        const response = await userAPI.uploadProfilePhoto(file);
                        const url = response.data.profile_picture_url;
                        setFormData(prev => ({
                          ...prev,
                          profile_picture_url: url
                        }));
                        setImageError(false); // Reset error state for new image
                        setSuccess('Profile picture updated successfully!');
                        // Refresh user in AuthContext to update profile picture everywhere
                        await refreshUser();
                      } catch (err) {
                        console.error('Failed to upload profile picture:', err);
                        setError(err.response?.data?.message || 'Failed to upload profile picture');
                      } finally {
                        setPhotoUploading(false);
                      }
                    }}
                    className="block w-full text-sm text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 
                               file:rounded-md file:border-0 file:text-sm file:font-semibold 
                               file:bg-blue-50 dark:file:bg-blue-900/30 file:text-blue-700 dark:file:text-blue-300 hover:file:bg-blue-100 dark:hover:file:bg-blue-900/40"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Upload a square image (max 5MB). It will be stored on the server.
                  </p>
                  {photoUploading && (
                    <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">Uploading photo...</p>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Visibility */}
            <div>
              <label htmlFor="profile_visibility" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Profile Visibility
              </label>
              <select
                id="profile_visibility"
                name="profile_visibility"
                value={formData.profile_visibility}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
              >
                <option value="public">Public - Anyone can see my profile</option>
                <option value="private">Private - Only I can see my profile</option>
              </select>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
              <Link
                to="/profile"
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-[#0999B3] dark:bg-[#0999B3] text-white rounded-md hover:bg-[#077A8F] dark:hover:bg-[#077A8F] disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Current Profile Preview */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md dark:shadow-gray-900/50 p-6 mt-8">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile Preview</h3>
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center overflow-hidden">
              {formData.profile_picture_url && !imageError ? (
                <img 
                  src={getImageUrl(formData.profile_picture_url)} 
                  alt="Preview" 
                  className="w-16 h-16 rounded-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <span className="text-xl text-gray-400 dark:text-gray-300 font-semibold">
                  {formData.username?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white">{formData.username || 'Username'}</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">{formData.bio || 'No bio yet'}</p>
              {formData.skills.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {formData.skills.slice(0, 3).map((skill, index) => (
                    <span key={index} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded">
                      {skill}
                    </span>
                  ))}
                  {formData.skills.length > 3 && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">+{formData.skills.length - 3} more</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}