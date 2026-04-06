import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useGroups } from '../context/GroupContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, Plus, User, FileText, Edit2, Trash2, Moon, Sun } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import AddExpenseForm from '../components/AddExpenseForm';
import AddGroupForm from '../components/AddGroupForm';
import AddMemberForm from '../components/AddMemberForm';
import SettleUpForm from '../components/SettleUpForm';
import ExportForm from '../components/ExportForm';
import MembersListModal from '../components/MembersListModal';
import ExpenseList from '../components/ExpenseList';
import DashboardCharts from '../components/DashboardCharts';
import generatePDFReport from '../utils/pdfGenerator';

export default function Dashboard() {
  const { theme, toggleTheme } = useTheme();
  const { currentUser, logout } = useAuth();
  const { groups, activeGroupId, setActiveGroupId, loading, expenses, usersMap, updateGroupName, deleteGroup } = useGroups();
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddGroupOpen, setIsAddGroupOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isSettleUpOpen, setIsSettleUpOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isMembersListOpen, setIsMembersListOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading dashboard...</div>;
  }

  const activeGroup = groups.find(g => g.id === activeGroupId);
  const isAdmin = activeGroup ? (!activeGroup.createdBy || activeGroup.createdBy === currentUser.uid) : false;

  function handleEditGroup() {
    if (!activeGroup || !isAdmin) return;
    const newName = window.prompt("Enter new group name:", activeGroup.name);
    if (newName && newName.trim()) {
      updateGroupName(activeGroup.id, newName);
    }
  }

  function handleDeleteGroup() {
    if (!activeGroup || !isAdmin) return;
    if (window.confirm(`Are you sure you want to completely delete "${activeGroup.name}" and ALL its expenses forever?`)) {
      deleteGroup(activeGroup.id);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 sticky top-0 z-30 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-cyan-500">
                SplitMate
              </h1>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button 
                onClick={toggleTheme}
                className="p-1.5 sm:p-2 text-gray-500 hover:text-brand-600 dark:text-gray-400 dark:hover:text-blue-400 rounded-full transition-colors"
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              
              <div className="hidden sm:flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
                  {currentUser?.photoURL ? (
                    <img src={currentUser.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User size={16} />
                  )}
                </div>
                <span className="font-medium max-w-[100px] truncate">{currentUser?.displayName || 'User'}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={logout} className="text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 px-2 sm:px-3">
                <LogOut size={18} className="sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        
        {/* Sidebar / Groups List */}
        <aside className="w-full md:w-64 flex-shrink-0 space-y-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900 dark:text-white">Your Groups</h2>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full dark:text-gray-300 dark:hover:bg-slate-800" onClick={() => setIsAddGroupOpen(true)}>
                  <Plus size={16} />
                </Button>
              </div>
              <div className="space-y-1">
                {groups.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No groups yet.</p>
                ) : (
                  groups.map(group => (
                    <button
                      key={group.id}
                      onClick={() => setActiveGroupId(group.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeGroupId === group.id 
                          ? 'bg-brand-50 text-brand-700 dark:bg-blue-900/30 dark:text-blue-400' 
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {group.name}
                    </button>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 space-y-6">
          {!activeGroup ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-dashed border-gray-300 dark:border-slate-700 p-12 text-center">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Select or create a group</h3>
              <p className="text-gray-500 dark:text-gray-400">You need an active group to manage expenses.</p>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800">
                <div className="w-full sm:w-auto flex justify-between items-center sm:block">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white truncate max-w-[200px] sm:max-w-[300px]">{activeGroup.name}</h2>
                    {isAdmin && (
                      <div className="flex items-center gap-1 opacity-60 hover:opacity-100 transition-opacity flex-shrink-0">
                        <button onClick={handleEditGroup} className="text-gray-500 dark:text-gray-400 hover:text-brand-600 dark:hover:text-blue-400 p-1" title="Rename Group">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={handleDeleteGroup} className="text-gray-500 dark:text-gray-400 hover:text-red-600 p-1" title="Delete Group">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => setIsMembersListOpen(true)}
                    className="text-sm text-brand-600 dark:text-blue-400 hover:text-brand-800 dark:hover:text-blue-300 hover:underline cursor-pointer font-medium whitespace-nowrap"
                  >
                    {Object.keys(activeGroup.members || {}).length} Members
                  </button>
                </div>
                <div className="flex flex-wrap w-full sm:w-auto gap-2">
                  <Button variant="outline" onClick={() => setIsExportOpen(true)} className="bg-white dark:bg-slate-800 dark:border-slate-700 dark:text-gray-200 hidden sm:flex">
                    <FileText size={16} className="mr-2" /> Export
                  </Button>
                  <Button variant="outline" onClick={() => setIsAddMemberOpen(true)} className="flex-1 sm:flex-none justify-center bg-white dark:bg-slate-800 dark:border-slate-700 dark:text-gray-200">
                    <User size={16} className="sm:mr-2" /> <span className="hidden sm:inline">Add Member</span>
                  </Button>
                  <Button variant="outline" onClick={() => setIsSettleUpOpen(true)} className="flex-1 sm:flex-none justify-center bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700">
                    Settle Up
                  </Button>
                  <Button onClick={() => { setExpenseToEdit(null); setIsAddExpenseOpen(true); }} className="flex-1 sm:flex-none justify-center dark:bg-blue-600 dark:hover:bg-blue-700">
                    <Plus size={16} className="mr-1 sm:mr-2" /> Expense
                  </Button>
                </div>
              </div>

              {/* Charts & Balances */}
              <DashboardCharts />

              {/* Expenses List */}
              <ExpenseList onEditClick={(expense) => {
                setExpenseToEdit(expense);
                setIsAddExpenseOpen(true);
              }} />
            </>
          )}
        </div>
      </main>

      <Modal 
        isOpen={isAddExpenseOpen} 
        onClose={() => { setIsAddExpenseOpen(false); setExpenseToEdit(null); }} 
        title={expenseToEdit ? "Edit Expense" : "Add New Expense"}
      >
        <AddExpenseForm onClose={() => { setIsAddExpenseOpen(false); setExpenseToEdit(null); }} expenseToEdit={expenseToEdit} />
      </Modal>

      <Modal 
        isOpen={isSettleUpOpen} 
        onClose={() => setIsSettleUpOpen(false)} 
        title="Settle Up Debt"
      >
        <SettleUpForm onClose={() => setIsSettleUpOpen(false)} />
      </Modal>

      <Modal 
        isOpen={isAddGroupOpen} 
        onClose={() => setIsAddGroupOpen(false)} 
        title="Create New Group"
      >
        <AddGroupForm onClose={() => setIsAddGroupOpen(false)} />
      </Modal>

      <Modal 
        isOpen={isAddMemberOpen} 
        onClose={() => setIsAddMemberOpen(false)} 
        title="Add Member to Group"
      >
        <AddMemberForm onClose={() => setIsAddMemberOpen(false)} />
      </Modal>

      <Modal 
        isOpen={isExportOpen} 
        onClose={() => setIsExportOpen(false)} 
        title="Export Statement options"
      >
        <ExportForm onClose={() => setIsExportOpen(false)} />
      </Modal>

      <Modal 
        isOpen={isMembersListOpen} 
        onClose={() => setIsMembersListOpen(false)} 
        title="Group Members"
      >
        <MembersListModal onClose={() => setIsMembersListOpen(false)} />
      </Modal>
    </div>
  );
}
