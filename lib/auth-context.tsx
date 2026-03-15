import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import {
  getCurrentUser,
  setCurrentUser,
  loginUser,
  signUp as signUpStorage,
  signIn as signInStorage,
  signOut as signOutStorage,
  seedData,
  switchUserRole,
  type UserProfile,
  type UserRole,
  type AuthError,
} from './storage';
import { supabase } from './supabase';

export type SignUpResult = AuthError | null | 'email_verification_sent';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  /** Sign up with email + password (Supabase). Returns null = success, AuthError = error, 'email_verification_sent' = check email then sign in. */
  signUp: (name: string, email: string, password: string, role: UserRole, roles?: UserRole[]) => Promise<SignUpResult>;
  /** Sign in with email + password (Supabase). */
  signIn: (email: string, password: string) => Promise<AuthError | null>;
  /** Legacy: login without password when Supabase not configured. */
  login: (name: string, email: string, role: UserRole, roles: UserRole[]) => Promise<void>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const stored = await getCurrentUser();
    setUser(stored);
  }, []);

  useEffect(() => {
    (async () => {
      await seedData();
      await refreshUser();
      setIsLoading(false);
    })();
  }, [refreshUser]);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      refreshUser();
    });
    return () => subscription.unsubscribe();
  }, [refreshUser]);

  const signUp = useCallback(async (
    name: string,
    email: string,
    password: string,
    role: UserRole,
    roles: UserRole[] = [role],
  ): Promise<SignUpResult> => {
    const result = await signUpStorage(name, email, password, role, roles);
    if ('error' in result) return result.error;
    if ('needsEmailVerification' in result) return 'email_verification_sent';
    setUser(result.user);
    return null;
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthError | null> => {
    const result = await signInStorage(email, password);
    if ('error' in result) return result.error;
    setUser(result.user);
    return null;
  }, []);

  const login = useCallback(async (name: string, email: string, role: UserRole, roles: UserRole[]) => {
    const u = await loginUser(name, email, role, roles);
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    await signOutStorage();
    setUser(null);
  }, []);

  const switchRole = useCallback(async (role: UserRole) => {
    const u = await switchUserRole(role);
    if (u) setUser(u);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, signUp, signIn, login, logout, switchRole }),
    [user, isLoading, signUp, signIn, login, logout, switchRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
