import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { getCurrentUser, setCurrentUser, loginUser, seedData, type UserProfile, type UserRole } from './storage';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  login: (name: string, email: string, role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await seedData();
      const stored = await getCurrentUser();
      setUser(stored);
      setIsLoading(false);
    })();
  }, []);

  const login = async (name: string, email: string, role: UserRole) => {
    const u = await loginUser(name, email, role);
    setUser(u);
  };

  const logout = async () => {
    await setCurrentUser(null);
    setUser(null);
  };

  const value = useMemo(() => ({ user, isLoading, login, logout }), [user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
