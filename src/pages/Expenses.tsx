import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useExpenses, useDeleteExpense } from '@/hooks/useExpenses';
import { ExpenseWithDetails } from '@/types/expense';
import AddExpenseDialog from '@/components/expenses/AddExpenseDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Plus, Trash2, Loader2, Receipt, Image, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: 'قيد المراجعة', variant: 'secondary' },
  approved: { label: 'مقبول', variant: 'default' },
  rejected: { label: 'مرفوض', variant: 'destructive' },
};

const Expenses: React.FC = () => {
  const { workerId, role } = useAuth();
  const isManager = role === 'admin' || role === 'branch_admin';

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAdd, setShowAdd] = useState(false);

  // Workers see only own, managers see all
  const { data: expenses, isLoading } = useExpenses(isManager ? null : workerId);
  const deleteExpense = useDeleteExpense();

  const filtered = expenses?.filter(e =>
    statusFilter === 'all' ? true : e.status === statusFilter
  );

  return (
    <div className="p-4 space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">
          {isManager ? 'إدارة المصاريف' : 'مصاريفي'}
        </h1>
        <Button size="sm" onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4 ml-1" />
          إضافة
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <Filter className="w-4 h-4 ml-1" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="pending">قيد المراجعة</SelectItem>
            <SelectItem value="approved">مقبول</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filtered?.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Receipt className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>لا توجد مصاريف</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered?.map(expense => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              isManager={isManager}
              isOwner={expense.worker_id === workerId}
              onDelete={() => deleteExpense.mutate(expense.id)}
            />
          ))}
        </div>
      )}

      <AddExpenseDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

const ExpenseCard: React.FC<{
  expense: ExpenseWithDetails;
  isManager: boolean;
  isOwner: boolean;
  onDelete: () => void;
}> = ({ expense, isManager, isOwner, onDelete }) => {
  const status = STATUS_MAP[expense.status] || STATUS_MAP.pending;

  return (
    <Card className="p-4 space-y-2">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-lg">{Number(expense.amount).toLocaleString('ar-DZ')} دج</span>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {expense.category?.name || 'غير مصنف'}
          </p>
          {isManager && expense.worker && (
            <p className="text-xs text-muted-foreground">
              👤 {expense.worker.full_name}
            </p>
          )}
        </div>
        <div className="text-left text-xs text-muted-foreground">
          {format(new Date(expense.expense_date), 'dd MMM yyyy', { locale: ar })}
        </div>
      </div>

      {expense.description && (
        <p className="text-sm text-foreground/80">{expense.description}</p>
      )}

      {expense.receipt_url && (
        <a
          href={expense.receipt_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          <Image className="w-3 h-3" />
          عرض الإيصال
        </a>
      )}

      {expense.status === 'rejected' && expense.rejection_reason && (
        <p className="text-xs text-destructive bg-destructive/10 p-2 rounded">
          سبب الرفض: {expense.rejection_reason}
        </p>
      )}

      {expense.reviewer && (
        <p className="text-xs text-muted-foreground">
          راجعه: {expense.reviewer.full_name}
        </p>
      )}

      <div className="flex gap-2 pt-1">
        {isOwner && expense.status === 'pending' && (
          <Button variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 className="w-3 h-3 ml-1" />
            حذف
          </Button>
        )}
      </div>
    </Card>
  );
};

export default Expenses;
