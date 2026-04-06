import React, { useState } from 'react';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useGroups } from '../context/GroupContext';

export default function AddGroupForm({ onClose }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { createGroup } = useGroups();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    
    setLoading(true);
    try {
      await createGroup(name.trim());
      onClose();
    } catch (err) {
      console.error("Failed to create group:", err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Group Name"
        placeholder="e.g. Flat A PG or Weekend Trip"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        autoFocus
      />
      <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" isLoading={loading}>Create Group</Button>
      </div>
    </form>
  );
}
