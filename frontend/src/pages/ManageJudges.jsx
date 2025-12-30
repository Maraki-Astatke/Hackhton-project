import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { judgingAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function ManageJudges() {
  const { isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [judges, setJudges] = useState([]);
  const [assignedJudges, setAssignedJudges] = useState([]);
  const [judgeLimits, setJudgeLimits] = useState({ min: 2, max: 15, count: 0, meetsMinimum: false, meetsMaximum: true });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
      loadAssignedJudges();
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
    try {
      const response = await judgingAPI.getAllJudges();
      setJudges(response.data.judges || []);
    } catch (error) {
      console.error('Failed to load judges:', error);
      setError('Failed to load judges');
    }
  };

  const loadAssignedJudges = async () => {
    if (!selectedHackathon) {
      setAssignedJudges([]);
      return;
    }
    try {
      console.log('🔄 Loading assigned judges for hackathon ID:', selectedHackathon);
      const response = await judgingAPI.getHackathonJudges(selectedHackathon);
      console.log('✅ Full API response:', response);
      console.log('✅ Response.data:', response.data);
      console.log('✅ Response.data.judges:', response.data?.judges);
      
      // Handle response - backend returns { judges: [...], limits: {...}, count: ... }
      let judges = [];
      if (response && response.data) {
        if (response.data.judges && Array.isArray(response.data.judges)) {
          judges = response.data.judges;
        } else if (Array.isArray(response.data)) {
          judges = response.data;
        }
        
        // Update judge limits info if available
        if (response.data.limits) {
          setJudgeLimits({
            min: response.data.limits.min || 2,
            max: response.data.limits.max || 15,
            count: response.data.count || judges.length,
            meetsMinimum: response.data.meetsMinimum !== undefined ? response.data.meetsMinimum : judges.length >= 2,
            meetsMaximum: response.data.meetsMaximum !== undefined ? response.data.meetsMaximum : judges.length < 15
          });
        } else {
          setJudgeLimits({
            min: 2,
            max: 15,
            count: judges.length,
            meetsMinimum: judges.length >= 2,
            meetsMaximum: judges.length < 15
          });
        }
      }
      
      console.log('✅ Parsed judges array:', judges);
      console.log('✅ Number of judges found:', judges.length);
      
      if (judges.length > 0) {
        console.log('✅ First judge:', judges[0]);
      }
      
      setAssignedJudges(judges);
      setError(''); // Clear any previous errors
    } catch (error) {
      console.error('❌ Failed to load assigned judges:', error);
      console.error('❌ Error response:', error.response);
      console.error('❌ Error status:', error.response?.status);
      console.error('❌ Error data:', error.response?.data);
      
      // If it's a 404 or the table doesn't exist, return empty array
      if (error.response?.status === 404) {
        console.log('⚠️ 404 - Hackathon not found or no judges');
        setAssignedJudges([]);
      } else if (error.response?.status === 500) {
        // Server error - might be table doesn't exist, return empty array
        console.log('⚠️ 500 - Server error, setting empty array');
        setAssignedJudges([]);
        setError('Server error loading assigned judges. Check backend logs.');
      } else if (error.response?.status === 403) {
        console.log('⚠️ 403 - Permission denied');
        setAssignedJudges([]);
        setError('You do not have permission to view judges for this hackathon');
      } else {
        setError('Failed to load assigned judges: ' + (error.response?.data?.message || error.message));
      }
    }
  };

  const handleAssignJudge = async (judgeId) => {
    if (!selectedHackathon) return;
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await judgingAPI.assignJudgeToHackathon({
        hackathon_id: selectedHackathon,
        judge_id: judgeId
      });
      console.log('✅ Assign judge response:', response.data);
      setSuccess('Judge assigned successfully!');
      
      // Wait a bit for backend to process
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Reload both lists to ensure they're in sync
      console.log('🔄 Reloading assigned judges after assignment...');
      await loadAssignedJudges();
      await loadJudges();
      console.log('✅ Reloaded judges lists');
    } catch (error) {
      console.error('❌ Failed to assign judge:', error);
      console.error('❌ Error details:', error.response?.data);
      
      // Even if judge is already assigned, reload the lists to show current state
      if (error.response?.data?.message?.includes('already assigned')) {
        console.log('⚠️ Judge already assigned - reloading lists anyway');
        setSuccess('Judge is already assigned to this hackathon');
        await new Promise(resolve => setTimeout(resolve, 200));
        await loadAssignedJudges();
        await loadJudges();
      } else {
        setError(error.response?.data?.message || 'Failed to assign judge');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveJudge = async (judgeId) => {
    if (!selectedHackathon) return;
    if (!window.confirm('Are you sure you want to remove this judge from the hackathon?')) {
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await judgingAPI.removeJudgeFromHackathon(selectedHackathon, judgeId);
      setSuccess('Judge removed successfully!');
      
      // Reload both lists to ensure they're in sync
      await Promise.all([
        loadAssignedJudges(),
        loadJudges()
      ]);
    } catch (error) {
      console.error('Failed to remove judge:', error);
      setError(error.response?.data?.message || 'Failed to remove judge');
    } finally {
      setLoading(false);
    }
  };

  if (!isOrganizer) {
    return null;
  }

  const assignedJudgeIds = assignedJudges.map(j => j.id);
  const availableJudges = judges.filter(j => !assignedJudgeIds.includes(j.id));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link to="/dashboard" className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A] font-medium">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Manage Judges</h1>
          <p className="text-gray-600 dark:text-gray-400">Assign and manage judges for your hackathons</p>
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
          <div className="mb-6 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3] px-4 py-3 rounded">
            {success}
          </div>
        )}

        {/* Judge Limits Warning */}
        {selectedHackathon && (
          <div className={`mb-6 px-4 py-3 rounded ${
            !judgeLimits.meetsMinimum 
              ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-300'
              : judgeLimits.count >= judgeLimits.max
              ? 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]'
              : 'bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/30 dark:border-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {!judgeLimits.meetsMinimum 
                    ? `⚠️ Warning: Hackathon needs at least ${judgeLimits.min} judges (currently has ${judgeLimits.count})`
                    : judgeLimits.count >= judgeLimits.max
                    ? `ℹ️ Maximum limit reached: ${judgeLimits.count}/${judgeLimits.max} judges`
                    : `✓ Judge count: ${judgeLimits.count}/${judgeLimits.max} (minimum: ${judgeLimits.min})`
                  }
                </p>
                {!judgeLimits.meetsMinimum && (
                  <p className="text-sm mt-1">
                    Assign more judges to ensure fair evaluation of projects.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Available Judges */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Available Judges</h2>
            {availableJudges.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No available judges</p>
            ) : (
              <div className="space-y-4">
                {availableJudges.map((judge) => (
                  <div
                    key={judge.id}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] dark:hover:border-[#0999B3] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">{judge.username}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{judge.email}</p>
                        {judge.bio && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{judge.bio}</p>
                        )}
                      </div>
                      <button
                        onClick={() => handleAssignJudge(judge.id)}
                        disabled={loading}
                        className="ml-4 px-4 py-2 bg-[#0999B3] text-white rounded-md hover:bg-[#08819A] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Judges */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Assigned Judges 
              {assignedJudges.length > 0 && (
                <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">({assignedJudges.length})</span>
              )}
            </h2>
            {loading && assignedJudges.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Loading assigned judges...</p>
            ) : assignedJudges.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 dark:text-gray-400 mb-4">No judges assigned yet</p>
                <button
                  onClick={loadAssignedJudges}
                  className="text-[#0999B3] dark:text-[#0999B3] hover:text-[#077A8F] dark:hover:text-[#08819A] text-sm font-medium"
                >
                  🔄 Refresh
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {assignedJudges.map((judge) => (
                  <div
                    key={judge.id}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-[#0999B3] dark:hover:border-[#0999B3] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">{judge.username}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{judge.email}</p>
                        {judge.bio && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{judge.bio}</p>
                        )}
                        {judge.assigned_at && (
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                            Assigned: {new Date(judge.assigned_at).toLocaleDateString()}
                          </p>
                        )}
                        {judge.assigned_projects_count > 0 && (
                          <p className="text-xs text-[#0999B3] dark:text-[#0999B3] mt-1">
                            {judge.assigned_projects_count} project(s) assigned
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemoveJudge(judge.id)}
                        disabled={loading}
                        className="ml-4 px-4 py-2 bg-[#0999B3] text-white rounded-md hover:bg-[#08819A] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

