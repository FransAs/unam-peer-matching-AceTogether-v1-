'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User as FirebaseUser, onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';

// Improved User interface
interface User {
  email: string | null;
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

// Enhanced AuthContextType - ADDED LOGOUT FUNCTION
interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  error: Error | null;
  logout: () => Promise<void>; // ← ADDED THIS
}

// Add error handling to context default value - ADDED LOGOUT FUNCTION
const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  loading: true,
  error: null,
  logout: async () => {} // ← ADDED THIS
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [mounted, setMounted] = useState(false);

  // ADDED LOGOUT FUNCTION
  const logout = async (): Promise<void> => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setError(null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to logout');
      setError(error);
      throw error;
    }
  };

  useEffect(() => {
    setMounted(true);
    
    // Improved error handling and cleanup
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser: FirebaseUser | null) => {
        try {
          if (firebaseUser) {
            const user: User = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
              emailVerified: firebaseUser.emailVerified
            };
            setCurrentUser(user);
          } else {
            setCurrentUser(null);
          }
        } catch (err) {
          setError(err instanceof Error ? err : new Error('An unknown error occurred'));
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        setError(error);
        setLoading(false);
      }
    );

    // Cleanup function
    return () => {
      unsubscribe();
      setMounted(false);
      setCurrentUser(null);
      setError(null);
    };
  }, []);

  if (!mounted) return null;

  return (
    <AuthContext.Provider value={{ currentUser, loading, error, logout }}> {/* ← ADDED LOGOUT HERE */}
      {!loading && children}
    </AuthContext.Provider>
  );
}

// Enhanced useAuth hook with error handling
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}