// src/pages/RequestSponsorship.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { sponsorAPI, hackathonAPI } from '../services/api';
import SponsorDashboard from '../components/dashboards/SponsorDashboard';
import React from 'react';

export default function RequestSponsorship() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const hackathonIdParam = searchParams.get('hackathonId');

  const [hackathons, setHackathons] = useState([]);
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    hackathon_id: hackathonIdParam || '',
    tier_id: '',
    amount: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [hackathonsRes, tiersRes] = await Promise.all([
        hackathonAPI.getAll({ limit: 100 }),
        sponsorAPI.getSponsorshipTiers()
      ]);

      setHackathons(hackathonsRes.data.hackathons || []);
      setTiers(tiersRes.data.tiers || []);

      if (hackathonIdParam) {
        setFormData(prev => ({ ...prev, hackathon_id: hackathonIdParam }));
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!formData.hackathon_id || !formData.tier_id || !formData.amount) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setSubmitting(true);
      await sponsorAPI.requestSponsorship(formData);
      setSuccess(true);
      setTimeout(() => {
        navigate('/sponsor/sponsorships');
      }, 2000);
    } catch (err) {
      console.error('Failed to submit sponsorship request:', err);
      setError(err.response?.data?.message || 'Failed to submit sponsorship request');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTier = tiers.find(t => t.id === parseInt(formData.tier_id));

  return (
    <SponsorDashboard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Request Sponsorship</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Submit a sponsorship request for a hackathon</p>
        </div>

        {error && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-4">
            <p className="text-[#0999B3] dark:text-[#0999B3]">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 rounded-lg p-4">
            <p className="text-[#0999B3] dark:text-[#0999B3]">Sponsorship request submitted successfully! Redirecting...</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7C3AED] border-t-transparent"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-6">
            {/* Hackathon Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Hackathon *
              </label>
              <select
                value={formData.hackathon_id}
                onChange={(e) => setFormData({ ...formData, hackathon_id: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-transparent dark:bg-gray-700 dark:text-white"
                required
              >
                <option value="">Choose a hackathon...</option>
                {hackathons.map((hackathon) => (
                  <option key={hackathon.id} value={hackathon.id}>
                    {hackathon.name} - {new Date(hackathon.start_date).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>

            {/* Tier Selection */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sponsorship Tier *
              </label>
              <div className="relative">
                <select
                  value={formData.tier_id}
                  onChange={(e) => {
                    const newTierId = e.target.value;
                    setFormData(prev => ({ ...prev, tier_id: newTierId }));
                  }}
                  className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-transparent bg-white dark:bg-gray-700 dark:text-white cursor-pointer appearance-none relative z-10"
                  required
                  disabled={loading || tiers.length === 0}
                >
                  <option value="">Choose a tier...</option>
                  {tiers.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.name} (Min: ${parseFloat(tier.min_amount).toLocaleString()})
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none z-20">
                  <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              {tiers.length === 0 && !loading && (
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">No tiers available</p>
              )}
              {selectedTier && (
                <div className="mt-2 p-3 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-lg">
                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                    <strong>{selectedTier.name}:</strong> {selectedTier.description}
                  </p>
                  {selectedTier.benefits && selectedTier.benefits.length > 0 && (
                    <ul className="text-sm text-gray-600 dark:text-gray-400 list-disc list-inside mt-2">
                      {selectedTier.benefits.map((benefit, idx) => (
                        <li key={idx}>{benefit}</li>
                      ))}
                    </ul>
                  )}
                  <p className="text-sm text-[#0999B3] dark:text-[#0999B3] font-medium mt-2">
                    Minimum Amount: ${parseFloat(selectedTier.min_amount).toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sponsorship Amount ($) *
              </label>
              <input
                type="number"
                min={selectedTier ? selectedTier.min_amount : 0}
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Enter amount"
                required
              />
              {selectedTier && formData.amount && parseFloat(formData.amount) < parseFloat(selectedTier.min_amount) && (
                <p className="mt-1 text-sm text-[#0999B3] dark:text-[#0999B3]">
                  Amount must be at least ${parseFloat(selectedTier.min_amount).toLocaleString()}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-[#0999B3] text-white py-3 px-6 rounded-lg hover:bg-[#077A8F] transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/sponsor/sponsorships')}
                className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </SponsorDashboard>
  );
}

