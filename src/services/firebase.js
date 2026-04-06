import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// TODO: Replace with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCYaV-F6Cpuedp9saZaYG-gB6AzoIXxUiU",
  authDomain: "expensesmanager-76084.firebaseapp.com",
  databaseURL:
    "https://expensesmanager-76084-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "expensesmanager-76084",
  storageBucket: "expensesmanager-76084.firebasestorage.app",
  messagingSenderId: "654160257928",
  appId: "1:654160257928:web:21f21dd5730b5ab0aa903d",
  measurementId: "G-2G153B2Z0J",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);

// Note: For development without valid keys, we will implement mock fallbacks or just throw explicit errors when connecting.
