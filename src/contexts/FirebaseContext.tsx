import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  unauthorizedDomain: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

function formatAuthError(
  err: unknown
): { message: string | null; unauthorizedDomain: string | null; shouldFallbackToRedirect: boolean } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return { message: null, unauthorizedDomain: null, shouldFallbackToRedirect: false };
  }
  if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
    return {
      message: 'Pop-up was blocked by Safari or your installed app. Try redirect sign-in below.',
      unauthorizedDomain: null,
      shouldFallbackToRedirect: true,
    };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return {
      message: host
        ? `Domain "${host}" is not authorized for Google Sign-In in Firebase Console yet.`
        : 'This domain is not authorized for Google Sign-In in Firebase Console yet.',
      unauthorizedDomain: host || null,
      shouldFallbackToRedirect: false,
    };
  }
  return {
    message: err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.',
    unauthorizedDomain: null,
    shouldFallbackToRedirect: false,
  };
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    void getRedirectResult(auth)
      .then((result) => {
        if (mounted && result?.user) {
          setUser(result.user);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        const parsed = formatAuthError(err);
        if (parsed.unauthorizedDomain) setUnauthorizedDomain(parsed.unauthorizedDomain);
        if (parsed.message) setAuthError(parsed.message);
      });

    const unsub = onAuthStateChanged(
      auth,
      (nextUser) => {
        if (!mounted) return;
        setUser(nextUser);
        setAuthReady(true);
      },
      (err) => {
        if (!mounted) return;
        setAuthError(err.message || 'Authentication listener error.');
        setAuthReady(true);
      }
    );

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const signInWithGoogleRedirect = async () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
    setAuthLoading(true);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err: unknown) {
      const parsed = formatAuthError(err);
      if (parsed.unauthorizedDomain) setUnauthorizedDomain(parsed.unauthorizedDomain);
      if (parsed.message) setAuthError(parsed.message);
      setAuthLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthLoading(false);
    } catch (err: unknown) {
      const parsed = formatAuthError(err);
      if (parsed.shouldFallbackToRedirect) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          const redirectParsed = formatAuthError(redirectErr);
          if (redirectParsed.unauthorizedDomain) setUnauthorizedDomain(redirectParsed.unauthorizedDomain);
          if (redirectParsed.message) setAuthError(redirectParsed.message);
          setAuthLoading(false);
          return;
        }
      }
      if (parsed.unauthorizedDomain) setUnauthorizedDomain(parsed.unauthorizedDomain);
      if (parsed.message) setAuthError(parsed.message);
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        authError,
        unauthorizedDomain,
        signInWithGoogle,
        signInWithGoogleRedirect,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider');
  }
  return ctx;
}
