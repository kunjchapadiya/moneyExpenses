import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useGroups } from '../context/GroupContext';
import { Button } from './ui/Button';
import { UserMinus } from 'lucide-react';

export default function MembersListModal({ onClose }) {
  const { currentUser } = useAuth();
  const { groups, activeGroupId, usersMap, kickMember } = useGroups();
  const [loadingId, setLoadingId] = useState(null);
  const [error, setError] = useState('');

  const activeGroup = groups.find(g => g.id === activeGroupId);
  if (!activeGroup) return null;

  // Allow current user to be admin if the group is a legacy group (no createdBy property)
  const isAdmin = !activeGroup.createdBy || activeGroup.createdBy === currentUser.uid;
  const members = Object.keys(activeGroup.members || {});

  async function handleRemove(uid) {
    if (!window.confirm("Are you sure you want to remove this member?")) return;
    
    setLoadingId(uid);
    setError('');
    try {
      await kickMember(uid);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
      
      <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 bg-gray-50 rounded-lg border border-gray-100 border-b-0">
        {members.map(uid => {
          const isMe = uid === currentUser.uid;
          const isCreatedBy = uid === activeGroup.createdBy;
          
          return (
            <div key={uid} className="flex items-center justify-between p-3 bg-white border-b border-gray-100 last:rounded-b-lg first:rounded-t-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-medium shadow-sm">
                  {(usersMap[uid]?.name || '?').charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    {usersMap[uid]?.name || uid}
                    {isMe && <span className="text-xs text-gray-500 font-normal">(You)</span>}
                  </span>
                  {isCreatedBy && <span className="text-xs text-brand-600 font-medium">Admin</span>}
                </div>
              </div>
              
              {isAdmin && !isMe && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2 h-8"
                  onClick={() => handleRemove(uid)}
                  isLoading={loadingId === uid}
                >
                  <UserMinus size={14} className={loadingId === uid ? "hidden" : "mr-1"} /> 
                  <span className="hidden sm:inline">Remove</span>
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <div className="pt-4 flex justify-end">
        <Button onClick={onClose} variant="outline">Close</Button>
      </div>
    </div>
  );
}
