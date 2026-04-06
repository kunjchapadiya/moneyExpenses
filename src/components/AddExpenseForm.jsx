import React, { useState } from 'react';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useGroups } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';

export default function AddExpenseForm({ onClose, expenseToEdit }) {
  const { currentUser } = useAuth();
  const { activeGroupId, addExpense, updateExpense, usersMap, groups } = useGroups();
  
  const activeGroup = groups.find(g => g.id === activeGroupId);
  const members = activeGroup ? Object.keys(activeGroup.members || {}) : [];
  
  const [description, setDescription] = useState(expenseToEdit?.description || '');
  const [amount, setAmount] = useState(expenseToEdit ? expenseToEdit.amount.toString() : '');
  const [splitType, setSplitType] = useState(expenseToEdit?.splitType || 'EQUAL'); // EQUAL or CUSTOM
  const [loading, setLoading] = useState(false);
  
  const [customSplits, setCustomSplits] = useState(() => {
    if (expenseToEdit && expenseToEdit.splitType === 'CUSTOM') {
      const splits = {};
      members.forEach(uid => {
        splits[uid] = expenseToEdit.participants[uid]?.amountOwed || '';
      });
      return splits;
    }
    return members.reduce((acc, uid) => ({ ...acc, [uid]: '' }), {});
  });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!description || !amount) return;

    setLoading(true);
    const numAmount = parseFloat(amount);
    
    let participants = {};
    
    if (splitType === 'EQUAL') {
      const splitAmount = numAmount / members.length;
      members.forEach(uid => {
        participants[uid] = {
          amountOwed: splitAmount,
          paid: expenseToEdit 
            ? expenseToEdit.participants[uid]?.paid || false
            : uid === currentUser.uid
        };
      });
    } else {
      // Validate custom splits equal total amount
      const totalCustom = Object.values(customSplits).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
      if (Math.abs(totalCustom - numAmount) > 0.01) {
        alert("Custom splits must equal the total amount!");
        setLoading(false);
        return;
      }
      
      members.forEach(uid => {
        participants[uid] = {
          amountOwed: parseFloat(customSplits[uid]) || 0,
          paid: expenseToEdit
            ? expenseToEdit.participants[uid]?.paid || false
            : uid === currentUser.uid
        };
      });
    }

    const expenseData = {
      description,
      amount: numAmount,
      payerId: expenseToEdit ? expenseToEdit.payerId : currentUser.uid,
      splitType,
      participants
    };
    if (!expenseToEdit) {
      expenseData.date = Date.now();
    }

    try {
      if (expenseToEdit) {
        await updateExpense(expenseToEdit.id, expenseData);
      } else {
        await addExpense(expenseData);
      }
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

    if (expenseToEdit && expenseToEdit.splitType === 'SETTLEMENT') {
      return (
        <div className="text-center py-6">
          <p className="text-xl font-medium text-gray-900 dark:text-white mb-2">Settlement Details</p>
          <p className="text-gray-600 dark:text-gray-300 mb-6 border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-4 rounded-lg">
            {usersMap[expenseToEdit.payerId]?.name || 'Unknown'} paid ₹{expenseToEdit.amount.toFixed(2)} to settle up.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Close</Button>
          </div>
        </div>
      );
    }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Input
        label="Description"
        placeholder="e.g. Dinner at Olive Garden"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        required
      />
      <Input
        label="Total Amount"
        type="number"
        step="0.01"
        min="0"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        required
      />

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Split Method</label>
        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-shadow ${splitType === 'EQUAL' ? 'bg-white dark:bg-slate-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
            onClick={() => setSplitType('EQUAL')}
          >
            Splits Equally
          </button>
          <button
            type="button"
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-shadow ${splitType === 'CUSTOM' ? 'bg-white dark:bg-slate-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
            onClick={() => setSplitType('CUSTOM')}
          >
            Custom Amounts
          </button>
        </div>
      </div>

      {splitType === 'CUSTOM' && (
        <div className="space-y-3 bg-gray-50 dark:bg-slate-800 p-4 rounded-lg border border-gray-100 dark:border-slate-700 max-h-48 overflow-y-auto">
          {members.map(uid => (
            <div key={uid} className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {usersMap[uid]?.name || uid}
              </span>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                className="w-24 h-8 bg-white dark:bg-slate-900"
                value={customSplits[uid] || ''}
                onChange={(e) => setCustomSplits({ ...customSplits, [uid]: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}

      <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" isLoading={loading}>{expenseToEdit ? 'Update Expense' : 'Save Expense'}</Button>
      </div>
    </form>
  );
}
