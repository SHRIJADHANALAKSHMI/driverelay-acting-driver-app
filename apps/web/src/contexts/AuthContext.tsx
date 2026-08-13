import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../lib/api';
import type { LoginDTO, RegisterCustomerDTO, RegisterDriverDTO, AuthResponse } from '@driverelay/shared';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: LoginDTO) => Promise<void>;
  registerCustomer: (data: RegisterCustomerDTO) => Promise<void>;
  registerDriver: (data: RegisterDriverDTO) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from local storage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('accessToken');

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.error('Failed to parse user from local storage');
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
      }
    }
    setIsLoading(false);
  }, []);

  const handleAuthResponse = (data: AuthResponse) => {
    setUser(data.user);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('accessToken', data.accessToken);
  };

  const login = async (data: LoginDTO) => {
    const response = await api.post<{ success: boolean; data: AuthResponse }>('/auth/login', data);
    handleAuthResponse(response.data.data);
  };

  const registerCustomer = async (data: RegisterCustomerDTO) => {
    const response = await api.post<{ success: boolean; data: AuthResponse }>('/auth/register/customer', data);
    handleAuthResponse(response.data.data);
  };

  const registerDriver = async (data: RegisterDriverDTO) => {
    const response = await api.post<{ success: boolean; data: AuthResponse }>('/auth/register/driver', data);
    handleAuthResponse(response.data.data);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    registerCustomer,
    registerDriver,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
