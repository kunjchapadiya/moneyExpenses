import React, { useState } from 'react';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useGroups } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';

export default function SettleUpForm({ onClose }) {
  const { currentUser } = useAuth();
  const { activeGroupId, addExpense, usersMap, groups } = useGroups();

  const activeGroup = groups.find(g => g.id === activeGroupId);
  const members = activeGroup ? Object.keys(activeGroup.members || {}) : [];

  // Exclude current user from the list of people to pay
  const possiblePayees = members.filter(uid => uid !== currentUser.uid);

  const [payeeId, setPayeeId] = useState(possiblePayees[0] || '');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!payeeId || !amount) return;

    setLoading(true);
    const numAmount = parseFloat(amount);

    // In a settlement, currentUser pays payeeId to clear debt.
    // So currentUser's amountOwed is 0 (they are gaining balance)
    // payeeId's amountOwed is numAmount (they are losing balance)
    const participants = {
      [payeeId]: { amountOwed: numAmount, paid: false },
      [currentUser.uid]: { amountOwed: 0, paid: true }
    };

    // Important: Fill in remaining members with 0 so the structure holds up
    members.forEach(uid => {
      if (uid !== payeeId && uid !== currentUser.uid) {
        participants[uid] = { amountOwed: 0, paid: false };
      }
    });

    const expenseData = {
      description: "Settlement",
      amount: numAmount,
      payerId: currentUser.uid,
      date: Date.now(),
      splitType: 'SETTLEMENT',
      participants
    };

    try {
      await addExpense(expenseData);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (possiblePayees.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-gray-500 mb-4">You are the only member in this group, so there is no one to settle up with yet.</p>
        <Button onClick={onClose}>Close</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Who are you paying?</label>
        <select
          className="flex h-10 w-full rounded-md border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={payeeId}
          onChange={(e) => setPayeeId(e.target.value)}
          required
        >
          {possiblePayees.map(uid => (
            <option key={uid} value={uid}>{usersMap[uid]?.name || uid}</option>
          ))}
        </select>
      </div>

      <Input
        label="Payment Amount"
        type="number"
        step="0.01"
        min="0.01"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        required
        autoFocus
      />

      <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" isLoading={loading}>Save Payment</Button>
      </div>
    </form>
  );
}
