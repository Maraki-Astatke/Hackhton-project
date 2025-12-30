// src/pages/TestConnection.jsx
import { useEffect, useState } from 'react';
import { hackathonAPI } from '../services/api';
import React from 'react';

export default function TestConnection() {
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const testAPI = async () => {
      try {
        const response = await hackathonAPI.getAll();
        setHackathons(response.data.hackathons);
      } catch (err) {
        console.error('API Test failed:', err);
        setError(err.response?.data?.message || 'Failed to connect to API');
      } finally {
        setLoading(false);
      }
    };
    testAPI();
  }, []);

  if (loading) return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Testing API Connection...</h1>
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  );

  if (error) return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4 text-red-600">Connection Failed</h1>
      <p className="text-red-500">{error}</p>
      <p className="mt-4">Make sure your backend is running on port 3002</p>
    </div>
  );

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4 text-green-600">✅ API Connection Successful!</h1>
      <p>Hackathons from backend: {hackathons.length}</p>
      {hackathons.map(hackathon => (
        <div key={hackathon.id} className="border p-4 my-2">
          <h3 className="font-bold">{hackathon.name}</h3>
          <p>{hackathon.description}</p>
          <p className="text-sm text-gray-500">Status: {hackathon.status}</p>
        </div>
      ))}
    </div>
  );
}