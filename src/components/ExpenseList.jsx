import React from 'react';
import { useGroups } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { Trash2, FileText, CheckCircle, Edit2 } from 'lucide-react';
import { Button } from './ui/Button';

export default function ExpenseList({ onEditClick }) {
  const { expenses, deleteExpense, usersMap } = useGroups();
  const { currentUser } = useAuth();

  if (!expenses || expenses.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm p-12 text-center text-gray-500 dark:text-gray-400">
        <FileText className="mx-auto h-12 w-12 text-gray-300 dark:text-slate-700 mb-3" />
        <p>No expenses recorded yet.</p>
        <p className="text-sm">Click "Add Expense" to get started.</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/50">
        <h3 className="font-semibold text-gray-900 dark:text-white">Recent Group Activity</h3>
      </div>
      <div className="divide-y divide-gray-100 dark:divide-slate-800">
        {expenses.map(expense => {
          const payerName = expense.payerId === currentUser.uid ? 'You' : (usersMap[expense.payerId]?.name || 'Unknown');
          const isSettlement = expense.splitType === 'SETTLEMENT';

          let summaryStatus = '';
          let summaryColor = '';

          // Settlement Logic
          if (isSettlement) {
            const payeeIds = Object.keys(expense.participants).filter(uid => expense.participants[uid].amountOwed > 0);
            const payeeId = payeeIds[0];
            const payeeName = payeeId === currentUser.uid ? 'You' : (usersMap[payeeId]?.name || 'Unknown');

            if (expense.payerId === currentUser.uid) {
              summaryStatus = `you paid ${payeeName}`;
              summaryColor = 'text-green-600';
            } else if (payeeId === currentUser.uid) {
              summaryStatus = `${payerName} paid you`;
              summaryColor = 'text-orange-500'; // Or green depending on perspective, but let's keep consistency
            } else {
              summaryStatus = `${payerName} paid ${payeeName}`;
              summaryColor = 'text-gray-500';
            }
          } else {
            // Normal Expense Logic
            const currentUserShare = expense.participants[currentUser.uid]?.amountOwed || 0;
            if (expense.payerId === currentUser.uid) {
              const othersShare = expense.amount - currentUserShare;
              summaryStatus = `you lent ₹${othersShare.toFixed(2)}`;
              summaryColor = 'text-green-600';
            } else if (currentUserShare > 0) {
              summaryStatus = `you owe ₹${currentUserShare.toFixed(2)}`;
              summaryColor = 'text-orange-500';
            } else {
              summaryStatus = 'not involved';
              summaryColor = 'text-gray-400';
            }
          }

          return (
            <div key={expense.id} className="p-4 sm:px-6 flex flex-col sm:flex-row gap-4 sm:items-center justify-between hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
              <div className="flex items-start gap-4">
                {isSettlement ? (
                  <div className="w-10 h-10 rounded-full bg-green-50 dark:bg-green-900/30 text-green-600 flex items-center justify-center flex-shrink-0">
                    <CheckCircle size={20} />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                    <FileText size={20} />
                  </div>
                )}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">{isSettlement ? 'Payment' : expense.description}</h4>
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {isSettlement ? (
                      <span className="font-medium text-gray-700 dark:text-gray-300">{payerName} paid ₹{expense.amount.toFixed(2)}</span>
                    ) : (
                      <>
                        <span className="font-medium text-gray-700 dark:text-gray-300">{payerName}</span>
                        <span>paid</span>
                        <span className="font-medium text-gray-700 dark:text-gray-300">₹{expense.amount.toFixed(2)}</span>
                      </>
                    )}
                    <span className="text-gray-300 dark:text-gray-600">•</span>
                    <span>{format(new Date(expense.date), 'MMM d, yyyy')}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-6 ml-14 sm:ml-0">
                <div className="text-right">
                  <div className={`text-sm font-medium ${summaryColor}`}>
                    {summaryStatus}
                  </div>
                </div>

                {/* Anyone can edit or delete an expense in the group */}
                <div className="flex items-center gap-1 opacity-60 hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-500 hover:text-brand-600 p-2 h-auto"
                    onClick={() => onEditClick(expense)}
                  >
                    <Edit2 size={16} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-500 hover:text-red-600 p-2 h-auto"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this?')) {
                        deleteExpense(expense.id);
                      }
                    }}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
