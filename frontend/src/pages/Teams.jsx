// src/pages/Teams.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { teamAPI, hackathonAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function Teams() {
  const { user, isAuthenticated, isOrganizer } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [filteredTeams, setFilteredTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [hackathonFilter, setHackathonFilter] = useState('all');
  const [hackathons, setHackathons] = useState([]);
  
  // STEP 5: Create Team Functionality
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    hackathon_id: '',
    max_size: 4,
    is_open: true
  });

  useEffect(() => {
    // Check if user is authenticated
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadTeamsAndHackathons();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    filterTeams();
  }, [teams, searchTerm, hackathonFilter]);

  // Real API Integration
  const loadTeamsAndHackathons = async () => {
    // Check if user is authenticated before making API calls
    const token = localStorage.getItem('token');
    if (!token) {
      console.error('No authentication token found');
      navigate('/login');
      return;
    }

    try {
      // Load hackathons first (this is critical for the dropdown)
      const hackathonsResponse = await hackathonAPI.getAll();
      console.log('Hackathons API response:', hackathonsResponse.data);
      const hackathonsData = hackathonsResponse.data.hackathons || [];
      setHackathons(hackathonsData);
      
      // Then load teams (this might fail if no hackathons, but that's okay)
      try {
        const teamsResponse = await teamAPI.getAll();
        console.log('Teams API response:', teamsResponse.data);
        setTeams(teamsResponse.data.teams || []);
      } catch (teamsError) {
        console.error('Failed to load teams:', teamsError);
        if (teamsError.response?.status === 401) {
          // Token expired or invalid
          navigate('/login');
          return;
        }
        setTeams([]);
      }
    } catch (error) {
      console.error('Failed to load hackathons:', error);
      if (error.response?.status === 401) {
        // Token expired or invalid
        navigate('/login');
        return;
      }
      setHackathons([]);
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  const filterTeams = () => {
    let filtered = teams;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(team =>
        team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        team.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Hackathon filter
    if (hackathonFilter !== 'all') {
      filtered = filtered.filter(team => team.hackathon_id.toString() === hackathonFilter);
    }

    setFilteredTeams(filtered);
  };

  // STEP 5: Create Team Functionality
  const handleCreateTeam = async (e) => {
    e.preventDefault();
    try {
      // Ensure hackathon_id is a number
      const formData = {
        ...createForm,
        hackathon_id: parseInt(createForm.hackathon_id) || createForm.hackathon_id
      };
      
      if (!formData.hackathon_id) {
        alert('Please select a hackathon');
        return;
      }
      
      const response = await teamAPI.create(formData);
      console.log('Team created:', response.data);
      setShowCreateModal(false);
      // Reload teams to show the new one
      loadTeamsAndHackathons();
      // Reset form
      setCreateForm({
        name: '',
        description: '',
        hackathon_id: '',
        max_size: 4,
        is_open: true
      });
    } catch (error) {
      console.error('Failed to create team:', error);
      alert('Failed to create team: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle Join Team
  const handleJoinTeam = async (teamId) => {
    try {
      const response = await teamAPI.joinTeam(teamId);
      alert(response.data.message || 'Successfully joined the team!');
      // Reload teams to update member count and is_member status
      loadTeamsAndHackathons();
    } catch (error) {
      console.error('Failed to join team:', error);
      alert('Failed to join team: ' + (error.response?.data?.message || error.message));
    }
  };

  // Show loading while checking auth or loading data
  if (loading || !isAuthenticated) {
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Find Your Team</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Join existing teams or create your own to collaborate on amazing projects
          </p>
        </div>

        {/* Action Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search teams by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              />
            </div>
            
            <div className="w-full md:w-48">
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

            {/* STEP 7: Updated Create Team Button */}
            <button 
              onClick={() => setShowCreateModal(true)}
              className="bg-[#0999B3] text-white px-6 py-2 rounded-lg hover:bg-[#077a8f] font-medium whitespace-nowrap"
            >
              Create New Team
            </button>
          </div>
        </div>

        {/* Teams Grid */}
        {filteredTeams.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">👥</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {teams.length === 0 ? "No teams created yet" : "No teams found"}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {teams.length === 0 
                ? "Be the first to create a team and start collaborating!"
                : "Try adjusting your search or filters."
              }
            </p>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="bg-[#0999B3] text-white px-6 py-3 rounded-lg hover:bg-[#077a8f] font-medium"
            >
              Create First Team
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTeams.map((team) => (
              <div key={team.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
                <div className="p-6">
                  {/* Team Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{team.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{team.hackathon_name}</p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      team.is_open ? 'bg-[#0999B3]/10 text-[#0999B3]' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {team.is_open ? 'Open' : 'Closed'}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                    {team.description}
                  </p>

                  {/* Team Info */}
                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300 mb-4">
                    <div className="flex items-center justify-between">
                      <span>👤 Members</span>
                      <span className="font-medium">
                        {team.member_count}/{team.max_size}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>🚀 Created by</span>
                      <span className="font-medium">{team.created_by_username}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <Link
                      to={`/teams/${team.id}`}
                      className="flex-1 bg-[#0999B3] text-white text-center py-2 px-4 rounded hover:bg-[#077a8f] transition-colors text-sm font-medium"
                    >
                      View Team
                    </Link>
                    {team.is_open && team.member_count < team.max_size && !team.is_member && !isOrganizer && (
                      <button 
                        onClick={() => handleJoinTeam(team.id)}
                        className="flex-1 bg-[#0999B3] text-white py-2 px-4 rounded hover:bg-[#077a8f] transition-colors text-sm font-medium"
                      >
                        Join Team
                      </button>
                    )}
                    {team.is_member && (
                      <span className="flex-1 bg-gray-200 text-gray-600 text-center py-2 px-4 rounded text-sm font-medium">
                        You're a member
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Team CTA */}
        <div className="mt-12 bg-[#0999B3] rounded-lg shadow-md p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Ready to Lead?</h2>
          <p className="text-white/90 mb-6 text-lg">
            Create your own team and bring your innovative ideas to life with like-minded developers.
          </p>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="bg-white dark:bg-gray-800 text-[#0999B3] dark:text-[#0999B3] py-3 px-8 rounded-lg hover:bg-[#0999B3]/10 dark:hover:bg-gray-700 font-semibold text-lg"
          >
            Create Your Team
          </button>
        </div>

        {/* STEP 6: Create Team Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
              <div className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Create New Team</h3>
                <form onSubmit={handleCreateTeam} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Team Name
                    </label>
                    <input
                      type="text"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
                      placeholder="Enter team name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Description
                    </label>
                    <textarea
                      value={createForm.description}
                      onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
                      rows="3"
                      placeholder="Describe your team's goals and focus"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Hackathon
                    </label>
                    <select
                      required
                      value={createForm.hackathon_id}
                      onChange={(e) => setCreateForm({...createForm, hackathon_id: parseInt(e.target.value) || ''})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Select a hackathon</option>
                      {hackathons.length === 0 ? (
                        <option value="" disabled>Loading hackathons...</option>
                      ) : (
                        hackathons.map(hackathon => (
                          <option key={hackathon.id} value={hackathon.id}>
                            {hackathon.name}
                          </option>
                        ))
                      )}
                    </select>
                    {hackathons.length === 0 && !loading && (
                      <p className="text-sm text-red-600 mt-1">No hackathons available. Please register for a hackathon first.</p>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Team Size
                      </label>
                      <select
                        value={createForm.max_size}
                        onChange={(e) => setCreateForm({...createForm, max_size: parseInt(e.target.value)})}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
                      >
                        <option value={2}>2 members</option>
                        <option value={3}>3 members</option>
                        <option value={4}>4 members</option>
                        <option value={5}>5 members</option>
                        <option value={6}>6 members</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Visibility
                      </label>
                      <select
                        value={createForm.is_open}
                        onChange={(e) => setCreateForm({...createForm, is_open: e.target.value === 'true'})}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
                      >
                        <option value={true}>Open - Anyone can join</option>
                        <option value={false}>Closed - Request to join</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0999B3] text-white rounded-md hover:bg-[#077a8f]"
                    >
                      Create Team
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

