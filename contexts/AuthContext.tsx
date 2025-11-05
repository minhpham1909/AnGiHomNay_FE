import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

type User = {
  userId: string;
  email: string;
  name?: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TOKEN: '@angi_auth_token',
  USER: '@angi_auth_user',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load saved auth state on startup
  useEffect(() => {
    loadAuthState();
  }, []);

  const loadAuthState = async () => {
    try {
      const [savedToken, savedUser] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.USER),
      ]);

      if (savedToken && savedUser) {
        // Validate token with backend to ensure user still exists
        try {
          const API_URL = getApiBaseUrl();
          // Use AbortController for timeout
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
          
          const response = await fetch(`${API_URL}/api/user/profile`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${savedToken}`,
            },
            body: JSON.stringify({ userId: JSON.parse(savedUser).userId }),
            signal: controller.signal,
          });
          
          clearTimeout(timeoutId);

          if (response.ok) {
            // User exists, restore session
            setToken(savedToken);
            setUser(JSON.parse(savedUser));
          } else if (response.status === 401 || response.status === 404) {
            // Token invalid or user doesn't exist, clear storage
            console.log('[Auth] Token invalid or user not found, clearing session');
            await Promise.all([
              AsyncStorage.removeItem(STORAGE_KEYS.TOKEN),
              AsyncStorage.removeItem(STORAGE_KEYS.USER),
            ]);
          }
        } catch (validateError: any) {
          // Network error or timeout - clear session if it's an auth error
          if (validateError.name === 'AbortError') {
            console.error('[Auth] Token validation timeout');
            // Don't clear session on timeout, might be network issue
          } else {
            console.error('[Auth] Error validating token:', validateError);
            // For other errors, assume token might be invalid
            await Promise.all([
              AsyncStorage.removeItem(STORAGE_KEYS.TOKEN),
              AsyncStorage.removeItem(STORAGE_KEYS.USER),
            ]);
          }
        }
      }
    } catch (error) {
      console.error('Error loading auth state:', error);
      // Clear storage on any error
      try {
        await Promise.all([
          AsyncStorage.removeItem(STORAGE_KEYS.TOKEN),
          AsyncStorage.removeItem(STORAGE_KEYS.USER),
        ]);
      } catch (clearError) {
        console.error('Error clearing storage:', clearError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getApiBaseUrl = (): string => {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && envUrl.length > 0) return envUrl;
    const extra = (Constants.expoConfig?.extra || {}) as any;
    if (extra.API_URL) return extra.API_URL as string;
    // Try derive from hostUri when running in Expo Go
    const hostUri = (Constants.expoConfig as any)?.hostUri || (Constants.manifest as any)?.hostUri;
    if (hostUri && typeof hostUri === 'string') {
      const host = hostUri.split(':')[0];
      return `http://${host}:3000`;
    }
    return 'http://localhost:3000';
  };

  const login = async (email: string, password: string) => {
    try {
      const API_URL = getApiBaseUrl();
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server trả về dữ liệu không hợp lệ. Vui lòng kiểm tra kết nối server.');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Đăng nhập thất bại');
      }

      const { token, user } = data;
      
      // Save to storage
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user)),
      ]);

      setToken(token);
      setUser(user);
    } catch (error: any) {
      throw error;
    }
  };

  const register = async (email: string, password: string, name?: string) => {
    try {
      const API_URL = getApiBaseUrl();
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, name }),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server trả về dữ liệu không hợp lệ. Vui lòng kiểm tra kết nối server.');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Đăng ký thất bại');
      }

      // Auto login after registration
      await login(email, password);
    } catch (error: any) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Clear storage
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.TOKEN),
        AsyncStorage.removeItem(STORAGE_KEYS.USER),
      ]);

      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Error logging out:', error);
      // Force clear anyway
      setToken(null);
      setUser(null);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      const API_URL = getApiBaseUrl();
      const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server trả về dữ liệu không hợp lệ. Vui lòng kiểm tra kết nối server.');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gửi email thất bại');
      }

      return data;
    } catch (error: any) {
      throw error;
    }
  };

  const resetPassword = async (resetToken: string, newPassword: string) => {
    try {
      const API_URL = getApiBaseUrl();
      const response = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: resetToken, newPassword }),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server trả về dữ liệu không hợp lệ. Vui lòng kiểm tra kết nối server.');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Đặt lại mật khẩu thất bại');
      }

      return data;
    } catch (error: any) {
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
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

