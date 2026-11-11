import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, User, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';
import { UserProfile, UserRole } from '../types';
import { INITIAL_USER_PROFILES } from '../utils/seedData';

// Cache access token in memory only (never in localStorage per security guidelines)
let cachedAccessToken: string | null = null;

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

interface AuthContextType {
  currentUser: User | null;
  accessToken: string | null;
  getAccessToken: () => Promise<string | null>;
  isGoogleDriveConnected: boolean;
  userProfile: UserProfile;
  availableProfiles: UserProfile[];
  switchProfileRole: (role: UserRole) => void;
  signInWithGoogle: () => Promise<{ user: User; accessToken: string | null } | null>;
  signOut: () => Promise<void>;
  isAuthLoading: boolean;
  canPerform: (permission: 'manage_org' | 'approve_songs' | 'manage_distribution' | 'trigger_automation' | 'view_analytics') => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => cachedAccessToken);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  
  // Default to Super Admin profile (Emiral Andi)
  const [userProfile, setUserProfile] = useState<UserProfile>(INITIAL_USER_PROFILES[0]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setUserProfile((prev) => ({
          ...prev,
          id: user.uid,
          email: user.email || 'user@auramusic.com',
          displayName: user.displayName || user.email?.split('@')[0] || 'Label User',
          avatarUrl: user.photoURL || prev.avatarUrl,
          // If logged in as admin email, enforce super_admin
          role: user.email === 'emiralandi@gmail.com' ? 'super_admin' : prev.role,
        }));
      } else {
        cachedAccessToken = null;
        setAccessToken(null);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const switchProfileRole = (role: UserRole) => {
    const matching = INITIAL_USER_PROFILES.find((p) => p.role === role);
    if (matching) {
      setUserProfile(matching);
    } else {
      setUserProfile((prev) => ({ ...prev, role }));
    }
  };

  const [isSigningIn, setIsSigningIn] = useState(false);

  const signInWithGoogle = async (): Promise<{ user: User; accessToken: string | null } | null> => {
    if (isSigningIn) return null;
    setIsSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken || null;
      if (token) {
        cachedAccessToken = token;
        setAccessToken(token);
      }
      return { user: result.user, accessToken: token };
    } catch (err: unknown) {
      const fbError = err as { code?: string; message?: string };
      // Ignore normal user cancellations or closed popup window to avoid noisy errors
      if (
        fbError?.code === 'auth/cancelled-popup-request' ||
        fbError?.code === 'auth/popup-closed-by-user' ||
        fbError?.code === 'auth/user-cancelled'
      ) {
        console.info('Google sign-in popup was cancelled or closed.');
      } else {
        console.warn('Google Sign-In notice:', fbError?.message || err);
      }
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOut = async () => {
    try {
      await fbSignOut(auth);
      cachedAccessToken = null;
      setAccessToken(null);
      // Reset to default super admin demo profile for seamless app exploration
      setUserProfile(INITIAL_USER_PROFILES[0]);
    } catch (err) {
      console.error('Sign Out Error:', err);
    }
  };

  const canPerform = (permission: 'manage_org' | 'approve_songs' | 'manage_distribution' | 'trigger_automation' | 'view_analytics'): boolean => {
    const role = userProfile.role;
    if (role === 'super_admin') return true;
    if (role === 'label_admin') {
      return permission !== 'manage_org';
    }
    if (role === 'music_manager') {
      return permission === 'approve_songs' || permission === 'trigger_automation' || permission === 'view_analytics';
    }
    if (role === 'distribution_manager') {
      return permission === 'manage_distribution' || permission === 'view_analytics';
    }
    if (role === 'analyst') {
      return permission === 'view_analytics';
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        accessToken,
        getAccessToken,
        isGoogleDriveConnected: Boolean(accessToken && currentUser),
        userProfile,
        availableProfiles: INITIAL_USER_PROFILES,
        switchProfileRole,
        signInWithGoogle,
        signOut,
        isAuthLoading,
        canPerform,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
