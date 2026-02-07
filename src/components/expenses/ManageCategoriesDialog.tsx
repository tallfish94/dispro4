import React, { useState } from 'react';
import { useExpenseCategories } from '@/hooks/useExpenses';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Trash2, Edit2, Loader2, Tag, X, Check } from 'lucide-react';
import { toast } from 'sonner';

interface ManageCategoriesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ManageCategoriesDialog: React.FC<ManageCategoriesDialogProps> = ({ open, onOpenChange }) => {
  const { data: categories, isLoading } = useExpenseCategories();
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Fetch all categories including inactive
  const allCategories = categories; // Already fetched with is_active=true, we'll also show inactive

  const handleAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setAdding(true);
    const { error } = await supabase.from('expense_categories').insert({ name: trimmed });
    setAdding(false);
    if (error) {
      if (error.code === '23505') {
        toast.error('هذا التصنيف موجود بالفعل');
      } else {
        toast.error('فشل في إضافة التصنيف');
      }
      return;
    }
    toast.success('تم إضافة التصنيف');
    setNewName('');
    queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
  };

  const handleUpdate = async (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const { error } = await supabase.from('expense_categories').update({ name: trimmed }).eq('id', id);
    if (error) {
      toast.error('فشل في تعديل التصنيف');
      return;
    }
    toast.success('تم تعديل التصنيف');
    setEditingId(null);
    queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const { error } = await supabase.from('expense_categories').update({ is_active: false }).eq('id', id);
    setDeletingId(null);
    if (error) {
      toast.error('فشل في حذف التصنيف');
      return;
    }
    toast.success('تم حذف التصنيف');
    queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            إدارة تصنيفات المصاريف
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add new category */}
          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="اسم التصنيف الجديد"
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
            />
            <Button onClick={handleAdd} disabled={!newName.trim() || adding} size="sm">
              {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </Button>
          </div>

          {/* Categories list */}
          {isLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {allCategories?.map(cat => (
                <Card key={cat.id} className="p-3 flex items-center justify-between">
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="h-8"
                        onKeyDown={e => e.key === 'Enter' && handleUpdate(cat.id)}
                      />
                      <Button size="sm" variant="ghost" onClick={() => handleUpdate(cat.id)}>
                        <Check className="w-4 h-4 text-primary" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{cat.name}</span>
                        {cat.name === 'أخرى' && (
                          <Badge variant="outline" className="text-xs">افتراضي</Badge>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setEditingId(cat.id); setEditName(cat.name); }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        {cat.name !== 'أخرى' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(cat.id)}
                            disabled={deletingId === cat.id}
                          >
                            {deletingId === cat.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5 text-destructive" />
                            )}
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ManageCategoriesDialog;
