import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Worker } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { UserPlus, Users, Loader2, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

const Workers: React.FC = () => {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  
  // Form state
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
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
      // Create Supabase auth user
      const email = `${username.trim().toLowerCase()}@aromaproma.local`;
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error('فشل إنشاء الحساب');
      }

      // Create worker record
      const passwordHash = btoa(password); // Simple hash for demo - use proper hashing in production
      const { data: workerData, error: workerError } = await supabase
        .from('workers')
        .insert({
          username: username.trim().toLowerCase(),
          full_name: fullName.trim(),
          password_hash: passwordHash,
          role: 'worker',
        })
        .select()
        .single();

      if (workerError) throw workerError;

      // Create user role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: authData.user.id,
          worker_id: workerData.id,
          role: 'worker',
        });

      if (roleError) throw roleError;

      toast.success('تم إضافة العامل بنجاح');
      setShowAddDialog(false);
      setUsername('');
      setFullName('');
      setPassword('');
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
            <p className="text-2xl font-bold">{workers.filter(w => w.role === 'worker').length}</p>
          </div>
        </CardContent>
      </Card>

      {/* Workers List */}
      <div className="space-y-3">
        {workers.filter(w => w.role === 'worker').map((worker) => (
          <Card key={worker.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold">{worker.full_name}</p>
                  <p className="text-sm text-muted-foreground">@{worker.username}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded ${worker.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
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

        {workers.filter(w => w.role === 'worker').length === 0 && (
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
