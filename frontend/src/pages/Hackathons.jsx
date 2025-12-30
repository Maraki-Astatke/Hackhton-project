// src/pages/Hackathons.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { hackathonAPI, getImageUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import AdvertisementSidebar from '../components/common/AdvertisementSidebar';
import React from 'react';

export default function Hackathons() {
  const { user, isAuthenticated, isOrganizer, isSponsor, isJudge } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [filteredHackathons, setFilteredHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [registrations, setRegistrations] = useState([]);
  const [registering, setRegistering] = useState({}); // Track which hackathon is being registered
  const itemsPerPage = 9;

  useEffect(() => {
    loadHackathons();
    if (isAuthenticated) {
      loadRegistrations();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    filterHackathons();
  }, [hackathons, searchTerm, statusFilter]);

  const loadHackathons = async () => {
    try {
      const response = await hackathonAPI.getAll();
      setHackathons(response.data.hackathons);
    } catch (error) {
      console.error('Failed to load hackathons:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRegistrations = async () => {
    try {
      const response = await hackathonAPI.getMyRegistrations();
      setRegistrations(response.data.registrations || []);
    } catch (error) {
      console.error('Failed to load registrations:', error);
    }
  };

  const handleRegister = async (hackathonId, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setRegistering(prev => ({ ...prev, [hackathonId]: true }));

    try {
      const response = await hackathonAPI.register({ hackathon_id: hackathonId });
      alert(response.data.message || 'Successfully registered for the hackathon!');
      // Reload registrations to update button state
      await loadRegistrations();
    } catch (error) {
      console.error('Failed to register:', error);
      alert('Failed to register: ' + (error.response?.data?.message || error.message));
    } finally {
      setRegistering(prev => ({ ...prev, [hackathonId]: false }));
    }
  };

  const isRegistered = (hackathonId) => {
    return registrations.some(reg => reg.hackathon_id === hackathonId);
  };

  const filterHackathons = () => {
    let filtered = hackathons;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(hackathon =>
        hackathon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        hackathon.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        hackathon.theme?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(hackathon => hackathon.status === statusFilter);
    }

    setFilteredHackathons(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Pagination
  const totalPages = Math.ceil(filteredHackathons.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentHackathons = filteredHackathons.slice(startIndex, startIndex + itemsPerPage);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0999B3] dark:border-[#0999B3]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Explore Hackathons</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Discover amazing hackathons and start building something incredible
          </p>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search Input */}
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search hackathons by name, description, or theme..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              />
            </div>
            
            {/* Status Filter */}
            <div className="w-full md:w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#0999B3] focus:border-[#0999B3] dark:bg-gray-700 dark:text-white"
              >
                <option value="all">All Status</option>
                <option value="published">Published</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-4">
          <p className="text-gray-600 dark:text-gray-400">
            Showing {currentHackathons.length} of {filteredHackathons.length} hackathons
          </p>
        </div>

        {/* Main Content */}
        <div>
          {/* Hackathons Grid */}
          <div>
        {currentHackathons.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No hackathons found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {hackathons.length === 0 
                ? "No hackathons available yet. Check back later!"
                : "Try adjusting your search or filters."
              }
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {currentHackathons.map((hackathon) => (
                <div key={hackathon.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
                  {/* Status Badge */}
                  <div className={`px-4 py-2 text-xs font-semibold ${
                    hackathon.status === 'published' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                    hackathon.status === 'ongoing' ? 'bg-[#0999B3]/20 dark:bg-[#0999B3]/30 text-[#0999B3] dark:text-[#0999B3]' :
                    hackathon.status === 'completed' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                    'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                  }`}>
                    {hackathon.status?.toUpperCase()}
                  </div>

                  <div className="p-6">
                    {/* Hackathon Name */}
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-2">
                      {hackathon.name}
                    </h3>

                    {/* Description */}
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-3">
                      {hackathon.description}
                    </p>

                    {/* Theme */}
                    {hackathon.theme && (
                      <div className="mb-4">
                        <span className="inline-block bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 text-xs px-2 py-1 rounded">
                          {hackathon.theme}
                        </span>
                      </div>
                    )}

                    {/* Details */}
                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300 mb-4">
                      <div className="flex items-center">
                        <span className="w-5">📅</span>
                        <span>
                          {new Date(hackathon.start_date).toLocaleDateString()} - {new Date(hackathon.end_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-5">📍</span>
                        <span>
                          {hackathon.location_type === 'virtual' ? 'Virtual Event' : 
                           hackathon.location_type === 'physical' ? hackathon.location : 
                           `${hackathon.location} (Hybrid)`}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-5">👤</span>
                        <span>Organized by {hackathon.organizer_username}</span>
                      </div>
                    </div>

                    {/* Sponsor Logos */}
                    {hackathon.sponsors && hackathon.sponsors.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 mb-4">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Sponsored by</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          {hackathon.sponsors.slice(0, 3).map((sponsor, idx) => (
                            sponsor.logo_url ? (
                              <img 
                                key={sponsor.sponsor_id || idx}
                                src={getImageUrl(sponsor.logo_url)}
                                alt={sponsor.company_name || 'Sponsor'}
                                className="h-10 w-10 rounded-full object-cover opacity-80 hover:opacity-100 transition-opacity border border-gray-200 dark:border-gray-600"
                                title={sponsor.company_name || 'Sponsor'}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              <div 
                                key={sponsor.sponsor_id || idx}
                                className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-700 text-xs flex items-center justify-center text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600"
                                title={sponsor.company_name || 'Sponsor'}
                              >
                                {sponsor.company_name?.substring(0, 2).toUpperCase() || 'SP'}
                              </div>
                            )
                          ))}
                          {hackathon.sponsors.length > 3 && (
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                              +{hackathon.sponsors.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex space-x-2 mt-4">
                      <Link
                        to={`/hackathons/${hackathon.id}`}
                        className="flex-1 bg-[#0999B3] text-white text-center py-2 px-4 rounded-md hover:bg-[#0888A3] transition-colors text-sm"
                      >
                        View Details
                      </Link>
                      {isSponsor && hackathon.status === 'published' && (
                        <Link
                          to={`/sponsor/request?hackathonId=${hackathon.id}`}
                          className="flex-1 bg-[#0999B3] text-white text-center py-2 px-4 rounded-md hover:bg-[#08819A] transition-colors text-sm"
                        >
                          Sponsor
                        </Link>
                      )}
                      {hackathon.status === 'published' && !isOrganizer && !isSponsor && !isJudge && (
                        isRegistered(hackathon.id) ? (
                          <button 
                            disabled
                            className="flex-1 bg-gray-400 text-white py-2 px-4 rounded-md cursor-not-allowed text-sm"
                          >
                            Registered ✓
                          </button>
                        ) : (
                          <button 
                            onClick={(e) => handleRegister(hackathon.id, e)}
                            disabled={registering[hackathon.id]}
                            className="flex-1 bg-[#0999B3] text-white py-2 px-4 rounded-md hover:bg-[#0888A3] transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {registering[hackathon.id] ? 'Registering...' : 'Register'}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  Previous
                </button>
                
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
          </div>

          {/* Sponsored Section - Moved to bottom */}
          <div className="mt-8">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wide">Sponsored</h3>
            <AdvertisementSidebar limit={3} />
          </div>
        </div>
      </div>
    </div>
  );
}