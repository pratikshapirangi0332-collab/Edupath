import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, AuthState } from '../types';
import { TOKEN_KEY, USER_KEY, API_ORIGIN } from '../constants';
import { phpApi } from '../lib/api';

export interface RegisterResult {
  requiresVerification?: boolean;
  verificationEmailSent?: boolean;
  smtpConfigured?: boolean;
  devVerificationNotice?: string;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<RegisterResult>;
  verifyEmailOtp: (email: string, otp: string) => Promise<void>;
  resendEmailOtp: (email: string) => Promise<RegisterResult>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  refreshUser: () => Promise<void>;
  resolveMediaUrl: (url?: string) => string | undefined;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  usn: string;
  phone?: string;
  branch: string;
  college: string;
  semester: number;
  graduationYear: number;
  scheme?: string;
  profilePhoto?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const userStr = localStorage.getItem(USER_KEY);
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        setState({ user, token, isAuthenticated: true, isLoading: false });
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    } else {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  const persistSession = useCallback((token: string, user: User) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    setState({ user, token, isAuthenticated: true, isLoading: false });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await phpApi.post('/auth/login', { email, password });
      const { token, user } = res.data.data;
      persistSession(token, user);
    },
    [persistSession]
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      const res = await phpApi.post('/auth/google', { idToken });
      const { token, user } = res.data.data;
      persistSession(token, user);
    },
    [persistSession]
  );

  const adminLogin = useCallback(
    async (email: string, password: string) => {
      const res = await phpApi.post('/admin/login', { email, password });
      const { token, user } = res.data.data;
      persistSession(token, user);
    },
    [persistSession]
  );

  const register = useCallback(
    async (data: RegisterData): Promise<RegisterResult> => {
      const res = await phpApi.post('/auth/register', data);
      const {
        token,
        user,
        requiresVerification,
        verificationEmailSent,
        smtpConfigured,
        devVerificationNotice,
      } = res.data.data;
      persistSession(token, user);
      return {
        requiresVerification,
        verificationEmailSent,
        smtpConfigured,
        devVerificationNotice,
      };
    },
    [persistSession]
  );

  const verifyEmailOtp = useCallback(
    async (email: string, otp: string) => {
      const res = await phpApi.post('/auth/verify-email', { action: 'verify', email, otp });
      const { token, user: updatedUser } = res.data.data || {};
      if (token && updatedUser) {
        persistSession(token, updatedUser);
      } else if (updatedUser) {
        localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
        setState((prev) => ({ ...prev, user: updatedUser }));
      }
    },
    [persistSession]
  );

  const resendEmailOtp = useCallback(async (email: string): Promise<RegisterResult> => {
    const res = await phpApi.post('/auth/verify-email', { action: 'resend', email });
    return res.data.data || {};
  }, []);

  const logout = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && !token.startsWith('demo-local-token')) {
      phpApi.post('/auth/logout').catch(() => {});
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && token.startsWith('demo-local-token')) {
      setState((prev) => {
        if (!prev.user) return prev;
        const updated = { ...prev.user, ...data, updatedAt: new Date().toISOString() };
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        return { ...prev, user: updated };
      });
      return;
    }
    const res = await phpApi.put('/users/profile', data);
    const updatedUser = res.data.data;
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    setState((prev) => ({ ...prev, user: updatedUser }));
  }, []);

  const uploadAvatar = useCallback(async (file: File) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && token.startsWith('demo-local-token')) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      setState((prev) => {
        if (!prev.user) return prev;
        const updated = { ...prev.user, profilePhoto: dataUrl };
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        return { ...prev, user: updated };
      });
      return;
    }

    const formData = new FormData();
    formData.append('avatar', file);
    const res = await phpApi.post('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const updatedUser = res.data.data;
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    setState((prev) => ({ ...prev, user: updatedUser }));
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || token.startsWith('demo-local-token')) return;
    try {
      const res = await phpApi.get('/auth/me');
      const user = res.data.data;
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      setState((prev) => ({ ...prev, user }));
    } catch {
      // ignore
    }
  }, []);

  const resolveMediaUrl = useCallback((url?: string) => {
    if (!url) return undefined;
    if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) return url;
    return `${API_ORIGIN}${url}`;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        loginWithGoogle,
        adminLogin,
        register,
        verifyEmailOtp,
        resendEmailOtp,
        logout,
        updateProfile,
        uploadAvatar,
        refreshUser,
        resolveMediaUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
