import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AuthState, Worker, AppRole, Branch } from '@/types/database';

export interface WorkerRole {
  role: AppRole;
  branch_id: string | null;
  branch_name: string | null;
}

interface AuthContextType extends AuthState {
  login: (username: string, password: string) => Promise<{ needsRoleSelection: boolean; needsBranchSelection: boolean; roles: WorkerRole[] }>;
  logout: () => Promise<void>;
  workerId: string | null;
  selectRole: (roleData: WorkerRole) => void;
  selectBranch: (branch: Branch | null) => void;
  activeBranch: Branch | null;
  availableRoles: WorkerRole[];
  switchRole: () => void;
  switchBranch: () => void;
  showRoleSelection: boolean;
  showBranchSelection: boolean;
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
  branchId?: string | null;
  branchName?: string | null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    role: null,
    isLoading: true,
    isAuthenticated: false,
  });
  const [workerId, setWorkerId] = useState<string | null>(null);
  const [activeBranch, setActiveBranch] = useState<Branch | null>(null);
  const [availableRoles, setAvailableRoles] = useState<WorkerRole[]>([]);
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [showBranchSelection, setShowBranchSelection] = useState(false);
  const [pendingWorker, setPendingWorker] = useState<Worker | null>(null);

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
        .from('workers_safe')
        .select('*')
        .eq('id', session.workerId)
        .maybeSingle();

      if (error || !workerData) {
        // Session is invalid, clear it
        localStorage.removeItem(STORAGE_KEY);
        setAuthState(prev => ({ ...prev, isLoading: false }));
        return;
      }

      // Fetch available roles for this worker
      const { data: rolesData } = await supabase.rpc('get_worker_roles', {
        p_worker_id: session.workerId
      });
      
      if (rolesData) {
        setAvailableRoles(rolesData as WorkerRole[]);
      }

      // Restore branch if saved
      if (session.branchId) {
        const { data: branchData } = await supabase
          .from('branches')
          .select('*')
          .eq('id', session.branchId)
          .maybeSingle();
        if (branchData) {
          setActiveBranch(branchData);
        }
      }

      // Session is valid
      setWorkerId(workerData.id);
      setAuthState({
        user: workerData as Worker,
        role: session.role,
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

    const workerData = data[0];

    // Build worker object from returned data
    const worker: Worker = {
      id: workerData.id,
      username: workerData.username,
      full_name: workerData.full_name,
      role: workerData.role as AppRole,
      branch_id: workerData.branch_id,
      is_active: workerData.is_active,
      created_at: workerData.created_at,
      updated_at: workerData.updated_at,
    };

    // Fetch available roles for this worker
    const { data: rolesData } = await supabase.rpc('get_worker_roles', {
      p_worker_id: worker.id
    });
    
    const roles = (rolesData as WorkerRole[]) || [];
    setAvailableRoles(roles);

    // Check if user has multiple roles
    if (roles.length > 1) {
      setPendingWorker(worker);
      setWorkerId(worker.id);
      setShowRoleSelection(true);
      return { needsRoleSelection: true, needsBranchSelection: false, roles };
    }

    // Single role - check if admin needs branch selection
    const selectedRole = roles.length === 1 ? roles[0] : { role: worker.role, branch_id: worker.branch_id, branch_name: null };
    
    if (selectedRole.role === 'admin') {
      setPendingWorker(worker);
      setWorkerId(worker.id);
      setAuthState({
        user: worker,
        role: 'admin',
        isLoading: false,
        isAuthenticated: false, // Not fully authenticated until branch is selected
      });
      setShowBranchSelection(true);
      return { needsRoleSelection: false, needsBranchSelection: true, roles };
    }

    // Complete login for non-admin single role
    completeLogin(worker, selectedRole.role, null);
    return { needsRoleSelection: false, needsBranchSelection: false, roles };
  };

  const selectRole = (roleData: WorkerRole) => {
    setShowRoleSelection(false);
    
    if (!pendingWorker) return;

    // If admin role selected, show branch selection
    if (roleData.role === 'admin') {
      setAuthState({
        user: pendingWorker,
        role: 'admin',
        isLoading: false,
        isAuthenticated: false,
      });
      setShowBranchSelection(true);
      return;
    }

    // Complete login with selected role
    completeLogin(pendingWorker, roleData.role, roleData.branch_id ? { id: roleData.branch_id, name: roleData.branch_name || '' } as Branch : null);
  };

  const selectBranch = (branch: Branch | null) => {
    setShowBranchSelection(false);
    
    if (!pendingWorker && !authState.user) return;
    
    const worker = pendingWorker || authState.user;
    if (!worker) return;

    setActiveBranch(branch);
    completeLogin(worker, authState.role || 'admin', branch);
  };

  const completeLogin = (worker: Worker, role: AppRole, branch: Branch | null) => {
    // Store session
    const session: StoredSession = {
      workerId: worker.id,
      username: worker.username,
      fullName: worker.full_name,
      role: role,
      branchId: branch?.id || null,
      branchName: branch?.name || null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));

    setPendingWorker(null);
    setWorkerId(worker.id);
    setActiveBranch(branch);
    setAuthState({
      user: worker,
      role: role,
      isLoading: false,
      isAuthenticated: true,
    });
  };

  const switchRole = () => {
    if (availableRoles.length > 1) {
      setShowRoleSelection(true);
    }
  };

  const switchBranch = () => {
    if (authState.role === 'admin') {
      setShowBranchSelection(true);
    }
  };

  const logout = async () => {
    localStorage.removeItem(STORAGE_KEY);
    setWorkerId(null);
    setActiveBranch(null);
    setAvailableRoles([]);
    setPendingWorker(null);
    setShowRoleSelection(false);
    setShowBranchSelection(false);
    setAuthState({
      user: null,
      role: null,
      isLoading: false,
      isAuthenticated: false,
    });
  };

  return (
    <AuthContext.Provider value={{ 
      ...authState, 
      login, 
      logout, 
      workerId,
      selectRole,
      selectBranch,
      activeBranch,
      availableRoles,
      switchRole,
      switchBranch,
      showRoleSelection,
      showBranchSelection,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
