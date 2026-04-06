import React, { useState } from 'react';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useGroups } from '../context/GroupContext';

export default function AddMemberForm({ onClose }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { addMember } = useGroups();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim()) return;
    
    setError('');
    setLoading(true);
    try {
      await addMember(email.trim());
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
      <Input
        label="Member Email Address"
        type="email"
        placeholder="friend@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        autoFocus
      />
      <p className="text-xs text-gray-500">
        The user must have already created an account on SplitMate for you to add them.
      </p>
      <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" isLoading={loading}>Add Member</Button>
      </div>
    </form>
  );
}
