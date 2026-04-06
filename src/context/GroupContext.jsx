import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { ref, onValue, push, set, remove, update } from 'firebase/database';
import { useAuth } from './AuthContext';

const GroupContext = createContext();

export function useGroups() {
  return useContext(GroupContext);
}

export function GroupProvider({ children }) {
  const { currentUser, isMockMode } = useAuth();
  const [groups, setGroups] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [realUsersMap, setRealUsersMap] = useState({});

  // Mock State for when Firebase is not connected
  const [mockGroups, setMockGroups] = useState([
    { id: 'g1', name: 'Flat A PG', createdAt: Date.now(), members: { 'mock-123': true, 'u2': true, 'u3': true } }
  ]);
  const [mockExpenses, setMockExpenses] = useState([
    {
      id: 'e1',
      groupId: 'g1',
      description: 'Electricity Bill',
      amount: 1200,
      payerId: 'mock-123',
      date: Date.now() - 86400000,
      splitType: 'EQUAL',
      participants: {
        'mock-123': { amountOwed: 400, paid: true },
        'u2': { amountOwed: 400, paid: false },
        'u3': { amountOwed: 400, paid: false }
      }
    }
  ]);

  // Load Groups
  useEffect(() => {
    if (!currentUser) return;

    if (isMockMode) {
      // Mock logic
      setGroups(mockGroups.filter(g => g.members[currentUser.uid]));
      setLoading(false);
      return;
    }

    // Real Firebase Logic
    const groupsRef = ref(db, 'groups');
    const unsubscribe = onValue(groupsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const userGroups = Object.entries(data)
          .map(([id, val]) => ({ id, ...val }))
          .filter(g => g.members && g.members[currentUser.uid]);
        setGroups(userGroups);
        if (userGroups.length > 0 && !activeGroupId) {
          setActiveGroupId(userGroups[0].id);
        }
      } else {
        setGroups([]);
      }
      setLoading(false);
    }, (error) => {
      console.error("Firebase Groups Read Error (check your database rules):", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser, isMockMode]);

  // Load Expenses for active group
  useEffect(() => {
    if (!activeGroupId) return;

    if (isMockMode) {
      setExpenses(mockExpenses.filter(e => e.groupId === activeGroupId).sort((a,b) => b.date - a.date));
      return;
    }

    const expensesRef = ref(db, `expenses/${activeGroupId}`);
    const unsubscribe = onValue(expensesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const expList = Object.entries(data).map(([id, val]) => ({ id, ...val }));
        expList.sort((a, b) => b.date - a.date);
        setExpenses(expList);
      } else {
        setExpenses([]);
      }
    }, (error) => {
      console.error("Firebase Expenses Read Error (check your database rules):", error);
    });

    return () => unsubscribe();
  }, [activeGroupId, isMockMode]);

  // Load All Users for mapping names and adding members
  useEffect(() => {
    if (isMockMode) return;
    const usersRef = ref(db, 'users');
    const unsubscribe = onValue(usersRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setRealUsersMap(data);
      }
    }, (error) => {
      console.error("Firebase Users Read Error:", error);
    });
    return () => unsubscribe();
  }, [isMockMode]);

  // Actions
  async function createGroup(name) {
    if (isMockMode) {
      const newGroup = {
        id: 'g' + Date.now(),
        name,
        createdAt: Date.now(),
        createdBy: currentUser.uid,
        members: { [currentUser.uid]: true }
      };
      setMockGroups([...mockGroups, newGroup]);
      setActiveGroupId(newGroup.id);
      return newGroup.id;
    }

    const groupsRef = ref(db, 'groups');
    const newGroupRef = push(groupsRef);
    await set(newGroupRef, {
      name,
      createdAt: Date.now(),
      createdBy: currentUser.uid,
      members: { [currentUser.uid]: true }
    });
    setActiveGroupId(newGroupRef.key);
    return newGroupRef.key;
  }

  async function addExpense(expenseData) {
    if (!activeGroupId) return;
    
    if (isMockMode) {
      const newExpense = {
        id: 'e' + Date.now(),
        groupId: activeGroupId,
        ...expenseData
      };
      setMockExpenses([...mockExpenses, newExpense]);
      return;
    }

    const expensesRef = ref(db, `expenses/${activeGroupId}`);
    const newExpRef = push(expensesRef);
    await set(newExpRef, expenseData);
  }

  async function deleteExpense(expenseId) {
    if (isMockMode) {
      setMockExpenses(mockExpenses.filter(e => e.id !== expenseId));
      return;
    }
    await remove(ref(db, `expenses/${activeGroupId}/${expenseId}`));
  }

  async function updateExpense(expenseId, expenseData) {
    if (!activeGroupId) return;
    if (isMockMode) {
      setMockExpenses(mockExpenses.map(e => e.id === expenseId ? { id: expenseId, ...e, ...expenseData } : e));
      return;
    }
    await update(ref(db, `expenses/${activeGroupId}/${expenseId}`), expenseData);
  }

  async function addMember(email) {
    if (!activeGroupId) return;
    if (isMockMode) {
      throw new Error("Cannot add members in mock mode.");
    }

    // Find user by email (case-insensitive)
    const foundEntry = Object.entries(realUsersMap).find(([uid, u]) => 
      u?.email?.toLowerCase() === email.toLowerCase()
    );
    if (!foundEntry) {
      throw new Error("No user found with this email. Make sure they have created an account!");
    }
    const [uid] = foundEntry;

    // Add them to the current active group
    await update(ref(db, `groups/${activeGroupId}/members`), {
      [uid]: true
    });
  }

  async function kickMember(memberUid) {
    if (!activeGroupId) return;
    const activeGroup = groups.find(g => g.id === activeGroupId);
    if (!activeGroup) return;

    if (activeGroup.createdBy && activeGroup.createdBy !== currentUser.uid) {
      throw new Error("Only the group creator (Admin) can remove members.");
    }
    if (memberUid === currentUser.uid) {
      throw new Error("You cannot remove yourself. You are the admin.");
    }

    if (isMockMode) {
      throw new Error("Cannot remove members in mock mode.");
    }

    await remove(ref(db, `groups/${activeGroupId}/members/${memberUid}`));
  }

  async function updateGroupName(groupId, newName) {
    if (!groupId || !newName.trim()) return;
    if (isMockMode) {
      setMockGroups(mockGroups.map(g => g.id === groupId ? { ...g, name: newName.trim() } : g));
      return;
    }
    await update(ref(db, `groups/${groupId}`), { name: newName.trim() });
  }

  async function deleteGroup(groupId) {
    if (!groupId) return;
    if (isMockMode) {
      setMockGroups(mockGroups.filter(g => g.id !== groupId));
      setMockExpenses(mockExpenses.filter(e => e.groupId !== groupId));
    } else {
      await remove(ref(db, `groups/${groupId}`));
      await remove(ref(db, `expenses/${groupId}`));
    }
    if (activeGroupId === groupId) {
      setActiveGroupId(null);
    }
  }

  // Active Users Map
  const usersMap = isMockMode ? {
    'mock-123': { name: currentUser?.displayName || 'You', avatar: '' },
    'u2': { name: 'Rahul', avatar: '' },
    'u3': { name: 'Amit', avatar: '' }
  } : realUsersMap;

  const value = {
    groups,
    activeGroupId,
    setActiveGroupId,
    expenses,
    loading,
    createGroup,
    updateGroupName,
    deleteGroup,
    addExpense,
    updateExpense,
    deleteExpense,
    addMember,
    kickMember,
    usersMap
  };

  return (
    <GroupContext.Provider value={value}>
      {children}
    </GroupContext.Provider>
  );
}
