import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  getAuthHeader: () => Promise<Record<string, string>>;
  signInWithGoogle: () => Promise<UserProfile>;
  loginWithPassword: (identifier: string, password: string) => Promise<UserProfile>;
  registerWithPassword: (payload: {
    name: string;
    email?: string;
    phone?: string;
    password: string;
  }) => Promise<UserProfile>;
  adminAccess: (passcode: string) => Promise<UserProfile>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [memoryToken, setMemoryToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const syncFirebaseUser = useCallback(async (idToken: string) => {
    const res = await fetch('/api/auth/firebase', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) {
      throw new Error('ไม่สามารถเชื่อมข้อมูลสมาชิกได้');
    }
    const data = await res.json();
    setUser(data.user);
    return data.user as UserProfile;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          await syncFirebaseUser(token);
        } catch (err) {
          console.error('Firebase sync error:', err);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [syncFirebaseUser]);

  const getAuthHeader = useCallback(async (): Promise<Record<string, string>> => {
    if (memoryToken) {
      return { Authorization: `Bearer ${memoryToken}` };
    }
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      return { Authorization: `Bearer ${token}` };
    }
    return {};
  }, [memoryToken]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    const token = await cred.user.getIdToken();
    setMemoryToken(null);
    return await syncFirebaseUser(token);
  }, [syncFirebaseUser]);

  const loginWithPassword = useCallback(
    async (identifier: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      }
      setMemoryToken(data.token);
      setUser(data.user);
      return data.user as UserProfile;
    },
    []
  );

  const registerWithPassword = useCallback(
    async (payload: {
      name: string;
      email?: string;
      phone?: string;
      password: string;
    }) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'สมัครสมาชิกไม่สำเร็จ');
      }
      setMemoryToken(data.token);
      setUser(data.user);
      return data.user as UserProfile;
    },
    []
  );

  const adminAccess = useCallback(async (passcode: string) => {
    const res = await fetch('/api/auth/admin-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'ยืนยันสิทธิ์ไม่สำเร็จ');
    }
    setMemoryToken(data.token);
    setUser(data.user);
    return data.user as UserProfile;
  }, []);

  const refreshProfile = useCallback(async () => {
    const headers = await getAuthHeader();
    if (!headers.Authorization) return;
    const res = await fetch('/api/auth/me', { headers });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  }, [getAuthHeader]);

  const logout = useCallback(async () => {
    setMemoryToken(null);
    setUser(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        getAuthHeader,
        signInWithGoogle,
        loginWithPassword,
        registerWithPassword,
        adminAccess,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
