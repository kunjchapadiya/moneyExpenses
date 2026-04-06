import React, { useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { useGroups } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import generatePDFReport from '../utils/pdfGenerator';

export default function ExportForm({ onClose }) {
  const { groups, activeGroupId, expenses, usersMap } = useGroups();
  const { currentUser } = useAuth();
  
  const [rangeType, setRangeType] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  function handleExport(e) {
    e.preventDefault();
    
    const activeGroup = groups.find(g => g.id === activeGroupId);
    if (!activeGroup || expenses.length === 0) {
      alert("No expenses to export.");
      return;
    }

    let filteredExpenses = [...expenses];
    const now = new Date();
    
    let startTimestamp = 0;
    let endTimestamp = Date.now();

    if (rangeType === 'WEEK') {
      startTimestamp = now.getTime() - (7 * 24 * 60 * 60 * 1000);
    } else if (rangeType === 'MONTH') {
      startTimestamp = now.getTime() - (30 * 24 * 60 * 60 * 1000);
    } else if (rangeType === 'QUARTER') {
      startTimestamp = now.getTime() - (90 * 24 * 60 * 60 * 1000);
    } else if (rangeType === 'CUSTOM') {
      if (!fromDate || !toDate) {
        alert("Please select both From and To dates.");
        return;
      }
      startTimestamp = new Date(fromDate).getTime();
      // Add 24 hours to the end date to include the whole day
      endTimestamp = new Date(toDate).getTime() + (24 * 60 * 60 * 1000) - 1;
    }

    if (rangeType !== 'ALL') {
      filteredExpenses = expenses.filter(e => {
        return e.date >= startTimestamp && e.date <= endTimestamp;
      });
    }

    if (filteredExpenses.length === 0) {
      alert("No expenses found in the selected date range.");
      return;
    }

    generatePDFReport(activeGroup, filteredExpenses, usersMap, currentUser);
    onClose();
  }

  return (
    <form onSubmit={handleExport} className="space-y-4">
      <div className="space-y-1">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Date Range for Statement</label>
        <select 
          className="flex h-10 w-full rounded-md border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={rangeType}
          onChange={e => setRangeType(e.target.value)}
        >
          <option value="ALL">All Time</option>
          <option value="WEEK">Last 7 Days</option>
          <option value="MONTH">Last 30 Days</option>
          <option value="QUARTER">Last Quarter (90 Days)</option>
          <option value="CUSTOM">Custom Date Range</option>
        </select>
      </div>

      {rangeType === 'CUSTOM' && (
        <div className="grid grid-cols-2 gap-4">
          <Input 
            label="From Date" 
            type="date" 
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            required
          />
          <Input 
            label="To Date" 
            type="date" 
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            required
          />
        </div>
      )}

      <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit">Download PDF</Button>
      </div>
    </form>
  );
}
