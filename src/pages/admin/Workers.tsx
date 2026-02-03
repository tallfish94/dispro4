import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Worker } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { UserPlus, Users, Loader2, Eye, EyeOff, Shield } from 'lucide-react';
import { toast } from 'sonner';

type AppRole = 'admin' | 'worker' | 'supervisor';

const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'مدير',
  supervisor: 'مشرف',
  worker: 'عامل',
};

const ROLE_COLORS: Record<AppRole, string> = {
  admin: 'bg-primary/20 text-primary',
  supervisor: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  worker: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
};

const Workers: React.FC = () => {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  
  // Form state
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AppRole>('worker');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchWorkers();
  }, []);

  const fetchWorkers = async () => {
    try {
      const { data, error } = await supabase
        .from('workers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWorkers(data || []);
    } catch (error) {
      console.error('Error fetching workers:', error);
      toast.error('فشل تحميل قائمة العمال');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !fullName.trim() || !password.trim()) {
      toast.error('الرجاء ملء جميع الحقول');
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
        throw new Error('اسم المستخدم موجود مسبقاً');
      }

      // Create worker record directly (no Supabase Auth needed)
      const passwordHash = btoa(password);
      const { error: workerError } = await supabase
        .from('workers')
        .insert({
          username: username.trim().toLowerCase(),
          full_name: fullName.trim(),
          password_hash: passwordHash,
          role: role,
        });

      if (workerError) throw workerError;

      toast.success('تم إضافة العامل بنجاح');
      setShowAddDialog(false);
      setUsername('');
      setFullName('');
      setPassword('');
      setRole('worker');
      fetchWorkers();
    } catch (error: any) {
      console.error('Error adding worker:', error);
      toast.error(error.message || 'فشل إضافة العامل');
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

      toast.success(worker.is_active ? 'تم تعطيل العامل' : 'تم تفعيل العامل');
      fetchWorkers();
    } catch (error) {
      console.error('Error toggling worker status:', error);
      toast.error('فشل تحديث الحالة');
    }
  };

  const updateWorkerRole = async (worker: Worker, newRole: AppRole) => {
    try {
      const { error } = await supabase
        .from('workers')
        .update({ role: newRole })
        .eq('id', worker.id);

      if (error) throw error;

      toast.success(`تم تغيير الصلاحية إلى ${ROLE_LABELS[newRole]}`);
      fetchWorkers();
    } catch (error) {
      console.error('Error updating worker role:', error);
      toast.error('فشل تحديث الصلاحية');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Filter out current admin from list (don't show self)
  const nonAdminWorkers = workers.filter(w => w.role !== 'admin');
  const allWorkers = workers;

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">إدارة العمال</h2>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button size="sm">
              <UserPlus className="w-4 h-4 ml-2" />
              إضافة عامل
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm" dir="rtl">
            <DialogHeader>
              <DialogTitle>إضافة عامل جديد</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddWorker} className="space-y-4">
              <div className="space-y-2">
                <Label>الاسم الكامل</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="أدخل الاسم الكامل"
                  className="text-right"
                />
              </div>
              <div className="space-y-2">
                <Label>اسم المستخدم</Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="أدخل اسم المستخدم"
                  className="text-right"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2">
                <Label>كلمة المرور</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور"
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
                <Label>الصلاحية</Label>
                <Select value={role} onValueChange={(val) => setRole(val as AppRole)}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الصلاحية" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="worker">عامل</SelectItem>
                    <SelectItem value="supervisor">مشرف</SelectItem>
                    <SelectItem value="admin">مدير</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    جاري الإضافة...
                  </>
                ) : (
                  'إضافة العامل'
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
            <p className="text-sm text-muted-foreground">إجمالي العمال</p>
            <p className="text-2xl font-bold">{allWorkers.length}</p>
          </div>
        </CardContent>
      </Card>

      {/* Workers List */}
      <div className="space-y-3">
        {allWorkers.map((worker) => (
          <Card key={worker.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{worker.full_name}</p>
                  <p className="text-sm text-muted-foreground">@{worker.username}</p>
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
                        <SelectItem value="worker">عامل</SelectItem>
                        <SelectItem value="supervisor">مشرف</SelectItem>
                        <SelectItem value="admin">مدير</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`text-xs px-2 py-1 rounded font-medium ${worker.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                    {worker.is_active ? 'نشط' : 'معطل'}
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

        {allWorkers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>لا يوجد عمال</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Workers;