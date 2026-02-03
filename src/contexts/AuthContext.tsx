import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AuthState, Worker, AppRole } from '@/types/database';

interface AuthContextType extends AuthState {
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  workerId: string | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const STORAGE_KEY = 'aroma_proma_session';

interface StoredSession {
  workerId: string;
  username: string;
  fullName: string;
  role: AppRole;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    role: null,
    isLoading: true,
    isAuthenticated: false,
  });
  const [workerId, setWorkerId] = useState<string | null>(null);

  useEffect(() => {
    // Check for stored session
    const storedSession = localStorage.getItem(STORAGE_KEY);
    if (storedSession) {
      try {
        const session: StoredSession = JSON.parse(storedSession);
        // Verify the session is still valid by checking the worker exists and is active
        verifyStoredSession(session);
      } catch (error) {
        console.error('Error parsing stored session:', error);
        localStorage.removeItem(STORAGE_KEY);
        setAuthState(prev => ({ ...prev, isLoading: false }));
      }
    } else {
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const verifyStoredSession = async (session: StoredSession) => {
    try {
      const { data: workerData, error } = await supabase
        .from('workers')
        .select('*')
        .eq('id', session.workerId)
        .eq('is_active', true)
        .maybeSingle();

      if (error || !workerData) {
        // Session is invalid, clear it
        localStorage.removeItem(STORAGE_KEY);
        setAuthState(prev => ({ ...prev, isLoading: false }));
        return;
      }

      // Session is valid
      setWorkerId(workerData.id);
      setAuthState({
        user: workerData as Worker,
        role: workerData.role as AppRole,
        isLoading: false,
        isAuthenticated: true,
      });
    } catch (error) {
      console.error('Error verifying session:', error);
      localStorage.removeItem(STORAGE_KEY);
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const login = async (username: string, password: string) => {
    // Hash the password the same way it was stored
    const passwordHash = btoa(password);
    
    // Verify credentials using the database function
    const { data, error } = await supabase.rpc('verify_worker_password', {
      p_username: username.toLowerCase(),
      p_password_hash: passwordHash,
    });

    if (error) {
      throw new Error('فشل في التحقق من بيانات الدخول');
    }

    if (!data || data.length === 0) {
      throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
    }

    const workerInfo = data[0];

    // Fetch full worker data
    const { data: workerData, error: workerError } = await supabase
      .from('workers')
      .select('*')
      .eq('id', workerInfo.id)
      .eq('is_active', true)
      .maybeSingle();

    if (workerError || !workerData) {
      throw new Error('حسابك غير مفعل. يرجى التواصل مع المدير لتفعيله.');
    }

    // Store session
    const session: StoredSession = {
      workerId: workerData.id,
      username: workerData.username,
      fullName: workerData.full_name,
      role: workerData.role as AppRole,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));

    setWorkerId(workerData.id);
    setAuthState({
      user: workerData as Worker,
      role: workerData.role as AppRole,
      isLoading: false,
      isAuthenticated: true,
    });
  };

  const logout = async () => {
    localStorage.removeItem(STORAGE_KEY);
    setWorkerId(null);
    setAuthState({
      user: null,
      role: null,
      isLoading: false,
      isAuthenticated: false,
    });
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, logout, workerId }}>
      {children}
    </AuthContext.Provider>
  );
};
