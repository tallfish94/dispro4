import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useTasks, TaskPriority } from '@/hooks/useTasks';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface AddTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AddTaskDialog: React.FC<AddTaskDialogProps> = ({ open, onOpenChange }) => {
  const { t } = useLanguage();
  const { role, activeBranch } = useAuth();
  const { createTask } = useTasks();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>('');

  const canAssignOthers = role === 'admin' || role === 'branch_admin' || role === 'supervisor';

  const { data: workers = [] } = useQuery({
    queryKey: ['workers-for-tasks', activeBranch?.id],
    queryFn: async () => {
      let query = supabase.from('workers').select('id, full_name').eq('is_active', true);
      if (activeBranch?.id) query = query.eq('branch_id', activeBranch.id);
      const { data } = await query;
      return data || [];
    },
    enabled: canAssignOthers && open,
  });

  const handleSubmit = () => {
    if (!title.trim()) return;
    createTask.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      due_date: dueDate || null,
      assigned_to: assignedTo || null,
    }, {
      onSuccess: () => {
        setTitle('');
        setDescription('');
        setPriority('medium');
        setDueDate('');
        setAssignedTo('');
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('tasks.add')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>{t('tasks.title_field')}</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder={t('tasks.title_placeholder')} />
          </div>
          <div>
            <Label>{t('tasks.description_field')}</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder={t('tasks.description_placeholder')} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t('tasks.priority')}</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{t('tasks.priority_low')}</SelectItem>
                  <SelectItem value="medium">{t('tasks.priority_medium')}</SelectItem>
                  <SelectItem value="high">{t('tasks.priority_high')}</SelectItem>
                  <SelectItem value="urgent">{t('tasks.priority_urgent')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t('tasks.due_date')}</Label>
              <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
          </div>
          {canAssignOthers && (
            <div>
              <Label>{t('tasks.assign_to')}</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger><SelectValue placeholder={t('tasks.general_task')} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">{t('tasks.general_task')}</SelectItem>
                  {workers.map(w => (
                    <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button onClick={handleSubmit} disabled={!title.trim() || createTask.isPending} className="w-full">
            {createTask.isPending ? '...' : t('tasks.add')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddTaskDialog;
