import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '../lib/api';
import { registerUnauthorizedHandler } from '../lib/authSession';

interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  registerCustomer: (data: RegisterData) => Promise<AuthUser>;
  registerDriver: (data: RegisterData) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'accessToken';
const USER_KEY = 'user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [token, storedUser] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(USER_KEY),
        ]);
        if (token && storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (e) {
        console.error('Failed to restore session', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const saveAuthSession = async (accessToken: string, authUser: AuthUser) => {
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync('token', accessToken);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(authUser));
    setUser(authUser);
  };

  const signIn = async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data.data;
    const accessToken: string = data.accessToken;
    const authUser: AuthUser = data.user;
    await saveAuthSession(accessToken, authUser);
    return authUser;
  };

  const registerCustomer = async (data: RegisterData): Promise<AuthUser> => {
    const res = await api.post('/auth/register/customer', data);
    const resData = res.data.data;
    const accessToken: string = resData.accessToken;
    const authUser: AuthUser = resData.user;
    await saveAuthSession(accessToken, authUser);
    return authUser;
  };

  const registerDriver = async (data: RegisterData): Promise<AuthUser> => {
    const res = await api.post('/auth/register/driver', data);
    const resData = res.data.data;
    const accessToken: string = resData.accessToken;
    const authUser: AuthUser = resData.user;
    await saveAuthSession(accessToken, authUser);
    return authUser;
  };

  const signOut = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync(USER_KEY);
    setUser(null);
  };

  useEffect(() => registerUnauthorizedHandler(() => signOut()), []);

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, registerCustomer, registerDriver, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
