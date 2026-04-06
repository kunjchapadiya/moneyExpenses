import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';
import { ref, set, get } from 'firebase/database';
import { auth, db } from '../services/firebase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Instead of failing entirely when firebase is not configured yet:
  const isMockMode = auth.app.options.apiKey === "YOUR_API_KEY";

  async function signup(email, password, name) {
    if (isMockMode) {
      setCurrentUser({ uid: 'mock-123', email, displayName: name });
      return;
    }
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName: name });
    
    // Save to Database
    await set(ref(db, 'users/' + userCredential.user.uid), {
      name,
      email,
      avatar: userCredential.user.photoURL || ''
    });
    
    return userCredential.user;
  }

  async function login(email, password) {
    if (isMockMode) {
      setCurrentUser({ uid: 'mock-123', email, displayName: "Mock User" });
      return;
    }
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function loginWithGoogle() {
    if (isMockMode) {
      setCurrentUser({ uid: 'mock-google-123', email: 'google@mock.com', displayName: "Mock Google" });
      return;
    }
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    
    // Check if user exists, if not create record
    const userRef = ref(db, 'users/' + result.user.uid);
    const snapshot = await get(userRef);
    if (!snapshot.exists()) {
      await set(userRef, {
        name: result.user.displayName,
        email: result.user.email,
        avatar: result.user.photoURL || ''
      });
    }
    return result.user;
  }

  function logout() {
    if (isMockMode) {
      setCurrentUser(null);
      return;
    }
    return signOut(auth);
  }

  function resetPassword(email) {
    if (isMockMode) return Promise.resolve();
    return sendPasswordResetEmail(auth, email);
  }

  useEffect(() => {
    if (isMockMode) {
      setLoading(false);
      return;
    }
    
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      // Auto-heal missing Realtime DB user record (happens if they signed up while DB rules were previously restricted)
      if (user) {
        try {
          const userRef = ref(db, 'users/' + user.uid);
          const snapshot = await get(userRef);
          if (!snapshot.exists()) {
            await set(userRef, {
              name: user.displayName || 'User',
              email: user.email,
              avatar: user.photoURL || ''
            });
          }
        } catch (e) {
          console.error("Could not sync user profile to DB:", e);
        }
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, [isMockMode]);

  const value = {
    currentUser,
    signup,
    login,
    loginWithGoogle,
    logout,
    resetPassword,
    isMockMode
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
