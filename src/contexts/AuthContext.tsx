import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { authApi, mockUsers } from '../services/api';

export type UserRole = 'farmer' | 'labor' | 'doctor' | 'shop' | 'transporter';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string | null;
  phone: string;
  location: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (data: { email: string; password: string; role: UserRole; name: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  loginWithUser: (user: User, token: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('cropconnect_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const result = await authApi.login(email, password);
      if (result.success && result.user) {
        setUser(result.user as User);
        localStorage.setItem('cropconnect_user', JSON.stringify(result.user));
        localStorage.setItem('cropconnect_token', result.token);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signup = useCallback(async (data: { email: string; password: string; role: UserRole; name: string }): Promise<boolean> => {
    setIsLoading(true);
    try {
      const result = await authApi.signup(data);
      if (result.success && result.user) {
        setUser(result.user as User);
        localStorage.setItem('cropconnect_user', JSON.stringify(result.user));
        localStorage.setItem('cropconnect_token', result.token);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      localStorage.removeItem('cropconnect_user');
      localStorage.removeItem('cropconnect_token');
      setIsLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    if (user) {
      // Optimistic update
      const updated = { ...user, ...data };
      setUser(updated);
      localStorage.setItem('cropconnect_user', JSON.stringify(updated));

      try {
        const result = await authApi.updateProfile(data);
        if (result.success && result.user) {
          setUser(result.user as User);
          localStorage.setItem('cropconnect_user', JSON.stringify(result.user));
        }
      } catch (error) {
        console.error('Failed to update profile on server:', error);
      }
    }
  }, [user]);

  const loginWithUser = useCallback(async (userData: User, token: string): Promise<boolean> => {
    try {
      setUser(userData);
      localStorage.setItem('cropconnect_user', JSON.stringify(userData));
      localStorage.setItem('cropconnect_token', token);
      return true;
    } catch {
      return false;
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, signup, logout, updateProfile, loginWithUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
