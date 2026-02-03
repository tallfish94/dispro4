import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AuthState, Worker, AppRole } from '@/types/database';

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    role: null,
    isLoading: true,
    isAuthenticated: false,
  });
  const [workerId, setWorkerId] = useState<string | null>(null);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        fetchUserRole(session.user.id);
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }));
      }
    });

    // Listen to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        await fetchUserRole(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        setAuthState({
          user: null,
          role: null,
          isLoading: false,
          isAuthenticated: false,
        });
        setWorkerId(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role, worker_id')
        .eq('user_id', userId)
        .maybeSingle();

      if (roleError) throw roleError;

      if (roleData) {
        setWorkerId(roleData.worker_id);
        
        if (roleData.worker_id) {
          const { data: workerData, error: workerError } = await supabase
            .from('workers')
            .select('*')
            .eq('id', roleData.worker_id)
            .maybeSingle();

          if (workerError) throw workerError;

          setAuthState({
            user: workerData as Worker,
            role: roleData.role as AppRole,
            isLoading: false,
            isAuthenticated: true,
          });
        } else {
          setAuthState({
            user: null,
            role: roleData.role as AppRole,
            isLoading: false,
            isAuthenticated: true,
          });
        }
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }));
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, logout, workerId }}>
      {children}
    </AuthContext.Provider>
  );
};
