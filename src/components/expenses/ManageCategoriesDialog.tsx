import React, { useState } from 'react';
import { useExpenseCategories } from '@/hooks/useExpenses';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Trash2, Edit2, Loader2, Tag, X, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { getCategoryName } from '@/utils/categoryName';
import TranslatableInput, { autoTranslateBeforeSave } from '@/components/translation/TranslatableInput';

interface ManageCategoriesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ManageCategoriesDialog: React.FC<ManageCategoriesDialogProps> = ({ open, onOpenChange }) => {
  const { data: categories, isLoading } = useExpenseCategories();
  const queryClient = useQueryClient();
  const { language, t } = useLanguage();

  const [newNameAr, setNewNameAr] = useState('');
  const [newNameFr, setNewNameFr] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameAr, setEditNameAr] = useState('');
  const [editNameFr, setEditNameFr] = useState('');
  const [editNameEn, setEditNameEn] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleAdd = async () => {
    if (!newNameAr.trim() && !newNameFr.trim() && !newNameEn.trim()) return;
    setAdding(true);

    // Auto-translate empty fields
    const translated = await autoTranslateBeforeSave(newNameAr, newNameFr, newNameEn);

    const { error } = await supabase.from('expense_categories').insert({
      name: translated.ar || translated.fr || translated.en,
      name_fr: translated.fr || null,
      name_en: translated.en || null,
    });
    setAdding(false);
    if (error) {
      if (error.code === '23505') {
        toast.error(t('expenses.category_exists'));
      } else {
        toast.error(t('common.error'));
      }
      return;
    }
    toast.success(t('expenses.category_added'));
    setNewNameAr(''); setNewNameFr(''); setNewNameEn('');
    queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
  };

  const handleUpdate = async (id: string) => {
    if (!editNameAr.trim() && !editNameFr.trim() && !editNameEn.trim()) return;

    const translated = await autoTranslateBeforeSave(editNameAr, editNameFr, editNameEn);

    const { error } = await supabase.from('expense_categories').update({
      name: translated.ar || translated.fr || translated.en,
      name_fr: translated.fr || null,
      name_en: translated.en || null,
    }).eq('id', id);

    if (error) {
      toast.error(t('common.error'));
      return;
    }
    toast.success(t('expenses.category_updated'));
    setEditingId(null);
    queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const { error } = await supabase.from('expense_categories').update({ is_active: false }).eq('id', id);
    setDeletingId(null);
    if (error) {
      toast.error(t('common.error'));
      return;
    }
    toast.success(t('expenses.category_deleted'));
    queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
  };

  const isDefaultCategory = (cat: any) => cat.name === 'أخرى';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            {t('expenses.manage_categories')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add new category with translatable input */}
          <div className="space-y-2 border rounded-lg p-3">
            <TranslatableInput
              valueAr={newNameAr}
              valueFr={newNameFr}
              valueEn={newNameEn}
              onChangeAr={setNewNameAr}
              onChangeFr={setNewNameFr}
              onChangeEn={setNewNameEn}
              label={t('expenses.category_name')}
              placeholder={t('expenses.category_name')}
            />
            <Button
              onClick={handleAdd}
              disabled={(!newNameAr.trim() && !newNameFr.trim() && !newNameEn.trim()) || adding}
              size="sm"
              className="w-full"
            >
              {adding ? <Loader2 className="w-4 h-4 animate-spin me-1" /> : <Plus className="w-4 h-4 me-1" />}
              {t('common.add')}
            </Button>
          </div>

          {/* Categories list */}
          {isLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {categories?.map(cat => (
                <Card key={cat.id} className="p-3">
                  {editingId === cat.id ? (
                    <div className="space-y-2">
                      <TranslatableInput
                        valueAr={editNameAr}
                        valueFr={editNameFr}
                        valueEn={editNameEn}
                        onChangeAr={setEditNameAr}
                        onChangeFr={setEditNameFr}
                        onChangeEn={setEditNameEn}
                      />
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => handleUpdate(cat.id)}>
                          <Check className="w-4 h-4 text-primary" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {getCategoryName(cat as any, language)}
                        </span>
                        {isDefaultCategory(cat) && (
                          <Badge variant="outline" className="text-xs">{t('expenses.default')}</Badge>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditNameAr(cat.name);
                            setEditNameFr((cat as any).name_fr || '');
                            setEditNameEn((cat as any).name_en || '');
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        {!isDefaultCategory(cat) && (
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
                    </div>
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
