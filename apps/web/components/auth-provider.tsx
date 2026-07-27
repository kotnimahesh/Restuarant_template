'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type UserRole = 'admin' | 'customer';

type AuthUser = {
  id: string;
  name: string;
  role: UserRole;
};

type StoredUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

type AuthContextValue = {
  user: AuthUser | null;
  login: (email: string, password: string) => boolean;
  signup: (payload: { name: string; email: string; password: string }) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const demoUsers: StoredUser[] = [
  { id: 'demo-admin', name: 'Admin', email: 'admin@beulah.com', password: 'admin123', role: 'admin' },
  { id: 'demo-customer', name: 'Customer', email: 'customer@beulah.com', password: 'customer123', role: 'customer' }
];

function getStoredUsers(): StoredUser[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const saved = window.localStorage.getItem('beulah-users');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function persistUsers(users: StoredUser[]) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('beulah-users', JSON.stringify(users));
  }
}

function goToRoute(target: string) {
  if (typeof window === 'undefined') {
    return;
  }

  const currentPath = window.location.pathname;
  if (currentPath === target) {
    return;
  }

  window.location.replace(target);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const stored = window.localStorage.getItem('beulah-user');
    if (!stored) {
      return;
    }

    try {
      const parsed = JSON.parse(stored) as AuthUser;
      setUser(parsed);

      if (pathname === '/login' || pathname === '/') {
        goToRoute(parsed.role === 'admin' ? '/admin' : '/customer');
        return;
      }

      if ((parsed.role === 'admin' && pathname.startsWith('/customer')) || (parsed.role === 'customer' && pathname.startsWith('/admin'))) {
        goToRoute(parsed.role === 'admin' ? '/admin' : '/customer');
      }
    } catch {
      window.localStorage.removeItem('beulah-user');
    }
  }, [pathname, router]);

  const login = (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const allUsers = [...demoUsers, ...getStoredUsers()];
    const match = allUsers.find((entry) => entry.email.toLowerCase() === normalized && entry.password === password);

    if (match) {
      const authUser = { id: match.id, name: match.name, role: match.role as UserRole };
      setUser(authUser);
      window.localStorage.setItem('beulah-user', JSON.stringify(authUser));
      goToRoute(match.role === 'admin' ? '/admin' : '/customer');
      return true;
    }

    return false;
  };

  const signup = (payload: { name: string; email: string; password: string }) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const trimmedName = payload.name.trim();
    const password = payload.password.trim();

    if (!trimmedName || !normalizedEmail || !password) {
      return false;
    }

    const allUsers = [...demoUsers, ...getStoredUsers()];
    const exists = allUsers.some((entry) => entry.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return false;
    }

    const newUser: StoredUser = {
      id: `user-${Date.now()}`,
      name: trimmedName,
      email: normalizedEmail,
      password,
      role: 'customer'
    };

    const nextUsers = [...getStoredUsers(), newUser];
    persistUsers(nextUsers);

    const authUser = { id: newUser.id, name: newUser.name, role: 'customer' as const };
    setUser(authUser);
    window.localStorage.setItem('beulah-user', JSON.stringify(authUser));
    goToRoute('/customer');
    return true;
  };

  const logout = () => {
    setUser(null);
    window.localStorage.removeItem('beulah-user');
    goToRoute('/login');
  };

  const value = useMemo(() => ({ user, login, signup, logout }), [user, login, signup, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
