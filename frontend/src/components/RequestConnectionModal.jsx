// src/components/RequestConnectionModal.jsx
import { useState } from 'react';
import { sponsorAPI } from '../services/api';
import React from 'react';

export default function RequestConnectionModal({ 
  isOpen, 
  onClose, 
  targetType, 
  targetId, 
  targetName,
  projectId = null,
  onSuccess 
}) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await sponsorAPI.createConnectionRequest({
        target_type: targetType,
        target_id: targetId,
        project_id: projectId,
        message: message.trim() || null
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
      setMessage('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send connection request');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Request to Connect</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            ✕
          </button>
        </div>

        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Send a connection request to <span className="font-semibold">{targetName}</span>
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Message (Optional)
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#7C3AED] focus:border-[#7C3AED] text-gray-900 bg-white dark:text-gray-100 dark:bg-gray-800 dark:border-gray-600"
              placeholder="Tell them why you'd like to connect..."
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              This message will be sent with your connection request
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-[#7C3AED] text-white rounded-md hover:bg-[#6D28D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

