import React, { useMemo } from 'react';
import { useGroups } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader } from './ui/Card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const COLORS = ['#16a34a', '#2563eb', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];

export default function DashboardCharts() {
  const { expenses, usersMap } = useGroups();
  const { currentUser } = useAuth();

  // Calculate Balances
  const balances = useMemo(() => {
    // Determine who owes whom
    // Positive means they are owed money, negative means they owe money
    const userBalances = {};
    
    // Initialize
    Object.keys(usersMap).forEach(uid => { userBalances[uid] = 0; });

    expenses.forEach(exp => {
      const payerId = exp.payerId;
      // Add total paid amount to payer
      userBalances[payerId] = (userBalances[payerId] || 0) + exp.amount;
      
      // Subtract what everyone owes from their balance
      Object.entries(exp.participants).forEach(([uid, part]) => {
        userBalances[uid] = (userBalances[uid] || 0) - part.amountOwed;
      });
    });

    return userBalances;
  }, [expenses, usersMap]);

  // Data for Charts
  const chartData = useMemo(() => {
    // Group expenses by payer to see who is spending
    const spendings = {};
    expenses.forEach(exp => {
      const name = usersMap[exp.payerId]?.name || 'Unknown';
      spendings[name] = (spendings[name] || 0) + exp.amount;
    });

    return Object.entries(spendings).map(([name, value]) => ({ name, value }));
  }, [expenses, usersMap]);

  const currentUserBalance = balances[currentUser?.uid] || 0;
  const isOwed = currentUserBalance > 0.01;
  const owes = currentUserBalance < -0.01;

  if (expenses.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Balances Summary */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <h3 className="font-semibold text-gray-900">Your Balance</h3>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-8">
          <div className="text-center">
            {isOwed && (
              <>
                <p className="text-gray-500 text-sm mb-1">You are owed</p>
                <p className="text-3xl font-bold text-green-600">₹{Math.abs(currentUserBalance).toFixed(2)}</p>
              </>
            )}
            {owes && (
              <>
                <p className="text-gray-500 text-sm mb-1">You owe</p>
                <p className="text-3xl font-bold text-orange-500">₹{Math.abs(currentUserBalance).toFixed(2)}</p>
              </>
            )}
            {!isOwed && !owes && (
              <>
                <p className="text-gray-500 text-sm mb-1">You are settled up</p>
                <p className="text-3xl font-bold text-gray-900">₹0.00</p>
              </>
            )}
          </div>

          <div className="mt-8 w-full">
            <h4 className="text-sm font-medium text-gray-900 border-b pb-2 mb-3">Group Balances</h4>
            <div className="space-y-3">
              {Object.entries(balances).map(([uid, balance]) => {
                if (uid === currentUser.uid) return null; // Skip current user in list
                const name = usersMap[uid]?.name || uid;
                return (
                  <div key={uid} className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">{name}</span>
                    <span className={`font-medium ${balance > 0.01 ? 'text-green-600' : balance < -0.01 ? 'text-orange-500' : 'text-gray-500'}`}>
                      {balance > 0.01 ? '+' : ''}{balance.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chart */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <h3 className="font-semibold text-gray-900">Group Spending</h3>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val}`} />
              <RechartsTooltip cursor={{fill: '#F3F4F6'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="value" fill="#16a34a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

    </div>
  );
}
