import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mentorAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function MentorAvailability() {
  const { isMentor } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [hackathons, setHackathons] = useState([]);
  const [savedAvailability, setSavedAvailability] = useState(null);
  const [availability, setAvailability] = useState({
    hackathon_id: '',
    is_available: true,
    available_hours_start: '',
    available_hours_end: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    notes: ''
  });

  useEffect(() => {
    if (!isMentor) {
      setError('Access denied. Mentor role required.');
      setLoading(false);
      return;
    }

    loadData();
  }, [isMentor]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load hackathons
      const hackathonsResponse = await hackathonAPI.getAll();
      const hackathonsList = hackathonsResponse.data.hackathons || [];
      setHackathons(hackathonsList);

      // Load current availability (general, not hackathon-specific)
      const availabilityResponse = await mentorAPI.getAvailability();
      const currentAvailability = availabilityResponse.data.availability;
      
      if (currentAvailability && (currentAvailability.id || currentAvailability.isAvailable !== undefined)) {
        setAvailability({
          hackathon_id: currentAvailability.hackathonId || '',
          is_available: currentAvailability.isAvailable !== false,
          available_hours_start: currentAvailability.availableHoursStart || '',
          available_hours_end: currentAvailability.availableHoursEnd || '',
          timezone: currentAvailability.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          notes: currentAvailability.notes || ''
        });
        // Set saved availability for display
        setSavedAvailability({
          ...currentAvailability,
          hackathon: currentAvailability.hackathonId ? 
            hackathonsList.find(h => h.id === currentAvailability.hackathonId) : null
        });
      }
    } catch (err) {
      console.error('Error loading data:', err);
      setError(err.response?.data?.message || 'Failed to load availability settings');
    } finally {
      setLoading(false);
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSuccess(false);

      const response = await mentorAPI.updateAvailability({
        hackathon_id: availability.hackathon_id || null,
        is_available: availability.is_available,
        available_hours_start: availability.available_hours_start || null,
        available_hours_end: availability.available_hours_end || null,
        timezone: availability.timezone,
        notes: availability.notes || null
      });

      setSuccess(true);
      
      // Update form with saved data
      const savedData = response.data.availability;
      setAvailability({
        hackathon_id: savedData.hackathonId || '',
        is_available: savedData.isAvailable !== false,
        available_hours_start: savedData.availableHoursStart || '',
        available_hours_end: savedData.availableHoursEnd || '',
        timezone: savedData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        notes: savedData.notes || ''
      });
      
      // Set saved availability for display
      const selectedHackathon = savedData.hackathonId ? 
        hackathons.find(h => h.id === savedData.hackathonId) : null;
      setSavedAvailability({
        ...savedData,
        hackathon: selectedHackathon
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error updating availability:', err);
      setError(err.response?.data?.message || 'Failed to update availability');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAvailability(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Set Availability</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Manage your availability for mentoring sessions</p>
            </div>
            <Link
              to="/dashboard"
              className="bg-gray-600 dark:bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Success Message */}
        {success && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/40 rounded-lg p-4 mb-6">
            <p className="text-[#0999B3] dark:text-[#0999B3]">✅ Availability updated successfully!</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0999B3] border-t-transparent"></div>
          </div>
        )}

        {/* Availability Form */}
        {!loading && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Hackathon Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Hackathon (Optional)
                </label>
                <select
                  name="hackathon_id"
                  value={availability.hackathon_id}
                  onChange={handleChange}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                >
                  <option value="">General Availability (All Hackathons)</option>
                  {hackathons.map((hackathon) => (
                    <option key={hackathon.id} value={hackathon.id}>
                      {hackathon.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Leave empty to set general availability, or select a specific hackathon
                </p>
              </div>

              {/* Availability Toggle */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_available"
                  id="is_available"
                  checked={availability.is_available}
                  onChange={handleChange}
                  className="h-4 w-4 text-[#0999B3] focus:ring-[#0999B3] border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                />
                <label htmlFor="is_available" className="ml-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  I am available for mentoring
                </label>
              </div>

              {/* Available Hours */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Available From (Time)
                  </label>
                  <input
                    type="time"
                    name="available_hours_start"
                    value={availability.available_hours_start}
                    onChange={handleChange}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                  />
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Start time for your availability</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Available Until (Time)
                  </label>
                  <input
                    type="time"
                    name="available_hours_end"
                    value={availability.available_hours_end}
                    onChange={handleChange}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                  />
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">End time for your availability</p>
                </div>
              </div>

              {/* Timezone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Timezone
                </label>
                <select
                  name="timezone"
                  value={availability.timezone}
                  onChange={handleChange}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  <option value="Europe/London">London (GMT)</option>
                  <option value="Europe/Paris">Paris (CET)</option>
                  <option value="Asia/Tokyo">Tokyo (JST)</option>
                  <option value="Asia/Shanghai">Shanghai (CST)</option>
                  <option value="Australia/Sydney">Sydney (AEST)</option>
                </select>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Current timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}
                </p>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={availability.notes}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Add any additional information about your availability, preferred communication methods, or special requirements..."
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3]"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <Link
                  to="/dashboard"
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#08819A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {saving ? 'Saving...' : 'Save Availability'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Saved Availability Display */}
        {savedAvailability && (
          <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Current Saved Availability</h2>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {savedAvailability.hackathonId ? 
                        (savedAvailability.hackathon?.name || `Hackathon ID: ${savedAvailability.hackathonId}`) : 
                        'General Availability'}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      savedAvailability.isAvailable !== false 
                        ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' 
                        : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                    }`}>
                      {savedAvailability.isAvailable !== false ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                </div>
                {savedAvailability.updatedAt && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Updated: {new Date(savedAvailability.updatedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit'
                    })}
                  </span>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {savedAvailability.availableHoursStart && savedAvailability.availableHoursEnd && (
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">Available Hours: </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      {savedAvailability.availableHoursStart} - {savedAvailability.availableHoursEnd}
                    </span>
                  </div>
                )}
                {savedAvailability.timezone && (
                  <div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">Timezone: </span>
                    <span className="text-gray-600 dark:text-gray-400">{savedAvailability.timezone}</span>
                  </div>
                )}
                {savedAvailability.notes && (
                  <div className="md:col-span-2">
                    <span className="font-medium text-gray-700 dark:text-gray-300">Notes: </span>
                    <span className="text-gray-600 dark:text-gray-400">{savedAvailability.notes}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Info Box */}
        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2">💡 Tips</h3>
          <ul className="text-sm text-blue-800 dark:text-blue-300 space-y-1 list-disc list-inside">
            <li>Set general availability to apply to all hackathons, or select a specific hackathon</li>
            <li>Your availability helps organizers and teams know when you're available for mentoring</li>
            <li>You can update your availability at any time</li>
            <li>Make sure your timezone is correct so your hours are displayed accurately</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

