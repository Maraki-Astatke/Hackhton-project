// src/components/common/AdvertisementSidebar.jsx
import { useState, useEffect } from 'react';
import { sponsorAPI } from '../../services/api';
import Advertisement from './Advertisement';
import React from 'react';

export default function AdvertisementSidebar({ hackathonId = null, limit = 3, className = '' }) {
  const [advertisements, setAdvertisements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdvertisements();
  }, [hackathonId]);

  const loadAdvertisements = async () => {
    try {
      setLoading(true);
      const params = {
        limit: limit
      };
      
      if (hackathonId) {
        params.hackathon_id = hackathonId;
      }

      const response = await sponsorAPI.getPublicAdvertisements(params);
      console.log('Advertisements loaded:', response.data.advertisements);
      console.log('Advertisement count:', response.data.advertisements?.length || 0);
      setAdvertisements(response.data.advertisements || []);
    } catch (error) {
      console.error('Failed to load advertisements:', error);
      console.error('Error details:', error.response?.data);
      setAdvertisements([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`${className}`}>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (advertisements.length === 0) {
    return null; // Don't show anything if no ads
  }

  // If limit is greater than 3, display in grid layout (for landing page)
  const isGridLayout = limit > 3;

  return (
    <div className={className}>
      {isGridLayout ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {advertisements.map((ad) => (
            <Advertisement key={ad.id} advertisement={ad} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {advertisements.map((ad) => (
            <Advertisement key={ad.id} advertisement={ad} />
          ))}
        </div>
      )}
    </div>
  );
}

