import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import {
  ApiError,
  apiRequest,
  clearToken,
  getToken,
  saveToken,
  type AuthResponse,
  type AuthUser,
} from '@/services/api';

type SessionStatus =
  | 'loading'
  | 'signedIn'
  | 'signedOut'
  | 'error';

type AuthContextValue = {
  user: AuthUser | null;
  status: SessionStatus;
  error: string | null;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  // Ignore responses from an earlier session or an unmounted provider.
  const operationVersion = useRef(0);
  const authenticationBusy = useRef(false);

  const refreshSession = useCallback(async () => {
    if (authenticationBusy.current) {
      return;
    }

    const version = ++operationVersion.current;

    try {
      const token = await getToken();

      if (version !== operationVersion.current) {
        return;
      }

      if (!token) {
        setUser(null);
        setError(null);
        setStatus('signedOut');
        return;
      }

      const result = await apiRequest<{ user: AuthUser }>(
        '/users/me',
        { authenticated: true }
      );

      if (version !== operationVersion.current) {
        return;
      }

      if (
        !result?.user ||
        typeof result.user._id !== 'string' ||
        typeof result.user.username !== 'string'
      ) {
        throw new Error('Unable to verify your account details.');
      }

      setUser(result.user);
      setError(null);
      setStatus('signedIn');
    } catch (caught) {
      if (version !== operationVersion.current) {
        return;
      }

      setUser(null);

      if (caught instanceof ApiError && caught.status === 401) {
        setError(null);
        setStatus('signedOut');
        return;
      }

      // A network failure should not delete a saved login token.
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to check your session. Please try again.'
      );
      setStatus('error');
    }
  }, []);

  const signIn = useCallback(
    async (username: string, password: string) => {
      if (authenticationBusy.current) {
        throw new Error('Please wait for the current request.');
      }

      authenticationBusy.current = true;
      const version = ++operationVersion.current;

      try {
        const result = await apiRequest<AuthResponse>(
          '/users/login',
          {
            method: 'POST',
            body: JSON.stringify({
              username: username.trim(),
              password,
            }),
          }
        );

        if (
          !result?.token ||
          typeof result.token !== 'string' ||
          !result.user ||
          typeof result.user._id !== 'string' ||
          typeof result.user.username !== 'string'
        ) {
          throw new Error(
            'The server returned incomplete login details.'
          );
        }

        if (version !== operationVersion.current) {
          throw new Error('Sign-in was interrupted. Please try again.');
        }

        try {
          await saveToken(result.token);
        } catch {
          throw new Error(
            'Unable to save your login session on this device.'
          );
        }

        if (version !== operationVersion.current) {
          throw new Error('Sign-in was interrupted. Please try again.');
        }

        setUser(result.user);
        setError(null);
        setStatus('signedIn');
      } finally {
        authenticationBusy.current = false;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    if (authenticationBusy.current) {
      throw new Error('Please wait for the current request.');
    }

    authenticationBusy.current = true;
    ++operationVersion.current;

    try {
      await clearToken();
      setUser(null);
      setError(null);
      setStatus('signedOut');
    } catch {
      setUser(null);
      setStatus('error');
      setError('Unable to clear your saved session. Please retry.');
      throw new Error('Unable to sign out. Please try again.');
    } finally {
      authenticationBusy.current = false;
    }
  }, []);

  useEffect(() => {
    void refreshSession();

    const subscription = AppState.addEventListener(
      'change',
      (nextState) => {
        if (nextState === 'active') {
          void refreshSession();
        }
      }
    );

    return () => {
      ++operationVersion.current;
      subscription.remove();
    };
  }, [refreshSession]);

  useEffect(() => {
    if (status !== 'signedIn') {
      return;
    }

    // Recheck with the backend while the app is in use.
    // The backend verifies the token's expiry on each request.
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void refreshSession();
      }
    }, 60_000);

    return () => clearInterval(interval);
  }, [status, refreshSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        error,
        signIn,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}