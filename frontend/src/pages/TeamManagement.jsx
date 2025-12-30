import { useState } from 'react';
import { teamAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

export default function TeamManagement({ team, onTeamUpdate, isTeamLead, isMember, onOpenChat }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: team.name,
    description: team.description,
    max_size: team.max_size,
    is_open: team.is_open
  });
  const [transferUserId, setTransferUserId] = useState('');

  const handleAction = async (action, data = null) => {
    setLoading(prev => ({ ...prev, [action]: true }));
    setError('');
    setSuccess('');

    try {
      switch (action) {
        case 'acceptRequest':
          await teamAPI.acceptJoinRequest(team.id, data.requestId);
          setSuccess('Join request accepted');
          break;
        case 'rejectRequest':
          await teamAPI.rejectJoinRequest(team.id, data.requestId);
          setSuccess('Join request rejected');
          break;
        case 'removeMember':
          await teamAPI.removeTeamMember(team.id, data.userId);
          setSuccess('Team member removed');
          break;
        case 'leaveTeam':
          await teamAPI.leaveTeam(team.id);
          setSuccess('You have left the team');
          window.location.href = '/teams'; // Redirect to teams page
          break;
        case 'updateTeam':
          await teamAPI.updateTeam(team.id, data);
          setSuccess('Team updated successfully');
          setShowEditModal(false);
          break;
        case 'transferLeadership':
          await teamAPI.transferLeadership(team.id, { new_lead_id: transferUserId });
          setSuccess('Leadership transferred successfully');
          setShowTransferModal(false);
          window.location.reload(); // Refresh to show new leadership
          break;
        case 'deleteTeam':
          await teamAPI.deleteTeam(team.id);
          setSuccess('Team deleted successfully');
          window.location.href = '/teams';
          break;
        default:
          break;
      }
      
      // Refresh team data
      if (onTeamUpdate) {
        onTeamUpdate();
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(prev => ({ ...prev, [action]: false }));
    }
  };

  const handleUpdateTeam = (e) => {
    e.preventDefault();
    handleAction('updateTeam', editForm);
  };

  const handleTransferLeadership = (e) => {
    e.preventDefault();
    if (!transferUserId) {
      setError('Please select a team member');
      return;
    }
    handleAction('transferLeadership');
  };

  const handleDeleteTeam = () => {
    if (window.confirm('Are you sure you want to delete this team? This action cannot be undone.')) {
      handleAction('deleteTeam');
    }
  };

  return (
    <div className="space-y-6">
      {/* Success/Error Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {/* Team Lead Management Section */}
      {isTeamLead && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Team Management</h3>
          
          {/* Join Requests */}
          {team.pending_requests && team.pending_requests.length > 0 && (
            <div className="mb-6">
              <h4 className="font-medium text-gray-900 mb-3">Pending Join Requests</h4>
              <div className="space-y-3">
                {team.pending_requests.map((request) => (
                  <div key={request.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div>
                      <p className="font-medium">{request.username}</p>
                      <p className="text-sm text-gray-600">{request.message}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleAction('acceptRequest', { requestId: request.id })}
                        disabled={loading.acceptRequest}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 disabled:opacity-50"
                      >
                        {loading.acceptRequest ? 'Accepting...' : 'Accept'}
                      </button>
                      <button
                        onClick={() => handleAction('rejectRequest', { requestId: request.id })}
                        disabled={loading.rejectRequest}
                        className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50"
                      >
                        {loading.rejectRequest ? 'Rejecting...' : 'Reject'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Team Members Management */}
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 mb-3">Team Members</h4>
            <div className="space-y-2">
              {team.members.map((member) => (
                <div key={member.user_id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-sm font-semibold">
                        {member.username.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">
                        {member.username} 
                        {member.role === 'lead' && (
                          <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                            Team Lead
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-600">{member.email}</p>
                    </div>
                  </div>
                  {member.role !== 'lead' && (
                    <button
                      onClick={() => handleAction('removeMember', { userId: member.user_id })}
                      disabled={loading.removeMember}
                      className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50"
                    >
                      {loading.removeMember ? 'Removing...' : 'Remove'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Management Actions */}
          <div className="flex flex-wrap gap-3">
            {onOpenChat && (
              <button
                onClick={onOpenChat}
                className="px-4 py-2 bg-[#0999B3] text-white rounded-lg hover:bg-[#077a8f] text-sm font-medium"
              >
                Team Chat
              </button>
            )}
            <button
              onClick={() => setShowEditModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              Edit Team
            </button>
            <button
              onClick={() => setShowTransferModal(true)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium"
            >
              Transfer Leadership
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
            >
              Delete Team
            </button>
          </div>
        </div>
      )}

      {/* Member Actions */}
      {isMember && !isTeamLead && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Actions</h3>
          <button
            onClick={() => handleAction('leaveTeam')}
            disabled={loading.leaveTeam}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
          >
            {loading.leaveTeam ? 'Leaving...' : 'Leave Team'}
          </button>
        </div>
      )}

      {/* Edit Team Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Edit Team</h3>
              <form onSubmit={handleUpdateTeam} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Team Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    rows="3"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Team Size
                    </label>
                    <select
                      value={editForm.max_size}
                      onChange={(e) => setEditForm({...editForm, max_size: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={2}>2 members</option>
                      <option value={3}>3 members</option>
                      <option value={4}>4 members</option>
                      <option value={5}>5 members</option>
                      <option value={6}>6 members</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Visibility
                    </label>
                    <select
                      value={editForm.is_open}
                      onChange={(e) => setEditForm({...editForm, is_open: e.target.value === 'true'})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={true}>Open</option>
                      <option value={false}>Closed</option>
                    </select>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading.updateTeam}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading.updateTeam ? 'Updating...' : 'Update Team'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Leadership Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Transfer Team Leadership</h3>
              <form onSubmit={handleTransferLeadership} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select New Team Lead
                  </label>
                  <select
                    value={transferUserId}
                    onChange={(e) => setTransferUserId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select a team member</option>
                    {team.members
                      .filter(member => member.user_id !== user.id && member.role !== 'lead')
                      .map(member => (
                        <option key={member.user_id} value={member.user_id}>
                          {member.username} ({member.email})
                        </option>
                      ))
                    }
                  </select>
                </div>
                
                <div className="bg-yellow-50 border border-yellow-200 p-3 rounded">
                  <p className="text-yellow-800 text-sm">
                    ⚠️ You will become a regular member after transferring leadership.
                    This action cannot be undone.
                  </p>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowTransferModal(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading.transferLeadership}
                    className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50"
                  >
                    {loading.transferLeadership ? 'Transferring...' : 'Transfer Leadership'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Team Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Delete Team</h3>
              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 p-4 rounded">
                  <p className="text-red-800 font-medium">⚠️ Warning: This action cannot be undone!</p>
                  <p className="text-red-700 text-sm mt-2">
                    Deleting the team will remove all team data, including:
                  </p>
                  <ul className="list-disc list-inside text-red-700 text-sm mt-1">
                    <li>All team members will be removed</li>
                    <li>Any pending join requests will be deleted</li>
                    <li>Team projects will be affected</li>
                  </ul>
                </div>
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteTeam}
                    disabled={loading.deleteTeam}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                  >
                    {loading.deleteTeam ? 'Deleting...' : 'Delete Team'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}