import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Worker, Branch } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { UserPlus, Users, Loader2, Eye, EyeOff, Shield, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

type AppRole = 'admin' | 'worker' | 'supervisor' | 'branch_admin';

const Workers: React.FC = () => {
  const { t } = useLanguage();
  const { activeBranch, role } = useAuth();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  
  // Form state
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [workerRole, setWorkerRole] = useState<AppRole>('worker');
  const [branchId, setBranchId] = useState<string>('none');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const ROLE_LABELS: Record<AppRole, string> = {
    admin: t('workers.role_admin'),
    branch_admin: t('workers.role_branch_admin'),
    supervisor: t('workers.role_supervisor'),
    worker: t('workers.role_worker'),
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter workers by activeBranch
  const filteredWorkers = useMemo(() => {
    if (role === 'admin' && activeBranch) {
      return workers.filter(w => w.branch_id === activeBranch.id);
    }
    return workers;
  }, [workers, activeBranch, role]);

  const fetchData = async () => {
    try {
      const [workersRes, branchesRes] = await Promise.all([
        supabase.from('workers').select('*').order('created_at', { ascending: false }),
        supabase.from('branches').select('*').eq('is_active', true).order('name')
      ]);

      if (workersRes.error) throw workersRes.error;
      if (branchesRes.error) throw branchesRes.error;

      setWorkers(workersRes.data || []);
      setBranches(branchesRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(t('common.loading'));
    } finally {
      setIsLoading(false);
    }
  };

  const getBranchName = (branchId: string | null) => {
    if (!branchId) return null;
    return branches.find(b => b.id === branchId)?.name;
  };

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !fullName.trim() || !password.trim()) {
      toast.error(t('auth.fill_all_fields'));
      return;
    }

    setIsSaving(true);
    try {
      // Check if username already exists
      const { data: existingWorker } = await supabase
        .from('workers')
        .select('id')
        .eq('username', username.trim().toLowerCase())
        .maybeSingle();

      if (existingWorker) {
        throw new Error(t('auth.invalid_credentials'));
      }

      // Create worker record directly (no Supabase Auth needed)
      const passwordHash = btoa(password);
      
      // Use activeBranch if admin has selected one
      const finalBranchId = branchId && branchId !== 'none' 
        ? branchId 
        : (role === 'admin' && activeBranch ? activeBranch.id : null);
      
      const { error: workerError } = await supabase
        .from('workers')
        .insert({
          username: username.trim().toLowerCase(),
          full_name: fullName.trim(),
          password_hash: passwordHash,
          role: workerRole,
          branch_id: finalBranchId,
          is_active: true, // Always active by default
        });

      if (workerError) throw workerError;

      toast.success(t('workers.add') + ' ✓');
      setShowAddDialog(false);
      setUsername('');
      setFullName('');
      setPassword('');
      setWorkerRole('worker');
      setBranchId('none');
      fetchData();
    } catch (error: any) {
      console.error('Error adding worker:', error);
      toast.error(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleWorkerStatus = async (worker: Worker) => {
    try {
      const { error } = await supabase
        .from('workers')
        .update({ is_active: !worker.is_active })
        .eq('id', worker.id);

      if (error) throw error;

      toast.success(worker.is_active ? t('common.inactive') : t('common.active'));
      fetchData();
    } catch (error) {
      console.error('Error toggling worker status:', error);
      toast.error(t('common.loading'));
    }
  };

  const updateWorkerRole = async (worker: Worker, newRole: AppRole) => {
    try {
      const { error } = await supabase
        .from('workers')
        .update({ role: newRole })
        .eq('id', worker.id);

      if (error) throw error;

      toast.success(`${t('workers.role')}: ${ROLE_LABELS[newRole]}`);
      fetchData();
    } catch (error) {
      console.error('Error updating worker role:', error);
      toast.error(t('common.loading'));
    }
  };

  const updateWorkerBranch = async (worker: Worker, newBranchId: string) => {
    try {
      const { error } = await supabase
        .from('workers')
        .update({ branch_id: newBranchId && newBranchId !== 'none' ? newBranchId : null })
        .eq('id', worker.id);

      if (error) throw error;

      toast.success(t('nav.branches') + ' ✓');
      fetchData();
    } catch (error) {
      console.error('Error updating worker branch:', error);
      toast.error(t('common.loading'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">{t('workers.title')}</h2>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button size="sm">
              <UserPlus className="w-4 h-4 ml-2" />
              {t('workers.add')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm" dir="rtl">
            <DialogHeader>
              <DialogTitle>{t('workers.add_new')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddWorker} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('workers.full_name')}</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('workers.full_name')}
                  className="text-right"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('auth.username')}</Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('auth.enter_username')}
                  className="text-right"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('auth.password')}</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.enter_password')}
                    className="text-right pl-10"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('workers.role')}</Label>
                <Select value={workerRole} onValueChange={(val) => setWorkerRole(val as AppRole)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('workers.select_role')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="worker">{t('workers.role_worker')}</SelectItem>
                    <SelectItem value="branch_admin">{t('workers.role_branch_admin')}</SelectItem>
                    <SelectItem value="supervisor">{t('workers.role_supervisor')}</SelectItem>
                    <SelectItem value="admin">{t('workers.role_admin')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {/* Show active branch info if admin has selected one, otherwise show dropdown */}
              {role === 'admin' && activeBranch ? (
                <div className="space-y-2">
                  <Label>{t('nav.branches')}</Label>
                  <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                    <p className="font-medium">{activeBranch.name}</p>
                    <p className="text-sm text-muted-foreground">{activeBranch.wilaya}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>{t('nav.branches')}</Label>
                  <Select value={branchId} onValueChange={setBranchId}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('branches.select')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('branches.no_admin')}</SelectItem>
                      {branches.map((branch) => (
                        <SelectItem key={branch.id} value={branch.id}>
                          {branch.name} - {branch.wilaya}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('workers.add')
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <Card className="bg-secondary text-secondary-foreground">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
            <Users className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('workers.total')}</p>
            <p className="text-2xl font-bold">{filteredWorkers.length}</p>
          </div>
        </CardContent>
      </Card>

      {/* Workers List */}
      <div className="space-y-3">
        {filteredWorkers.map((worker) => (
          <Card key={worker.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{worker.full_name}</p>
                  <p className="text-sm text-muted-foreground">@{worker.username}</p>
                  
                  {/* Branch */}
                  <div className="mt-2 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <Select
                      value={worker.branch_id || 'none'}
                      onValueChange={(val) => updateWorkerBranch(worker, val)}
                    >
                      <SelectTrigger className="h-8 w-auto min-w-[120px]">
                        <SelectValue placeholder={t('branches.select')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t('branches.no_admin')}</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Role */}
                  <div className="mt-2 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-muted-foreground" />
                    <Select
                      value={worker.role}
                      onValueChange={(val) => updateWorkerRole(worker, val as AppRole)}
                    >
                      <SelectTrigger className="h-8 w-auto min-w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="worker">{t('workers.role_worker')}</SelectItem>
                        <SelectItem value="branch_admin">{t('workers.role_branch_admin')}</SelectItem>
                        <SelectItem value="supervisor">{t('workers.role_supervisor')}</SelectItem>
                        <SelectItem value="admin">{t('workers.role_admin')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`text-xs px-2 py-1 rounded font-medium ${worker.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                    {worker.is_active ? t('common.active') : t('common.inactive')}
                  </span>
                  <Switch
                    checked={worker.is_active}
                    onCheckedChange={() => toggleWorkerStatus(worker)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {workers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{t('workers.no_workers')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Workers;
