import React, { useState } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { ExpenseWithDetails } from '@/types/expense';
import ReviewExpenseDialog from '@/components/expenses/ReviewExpenseDialog';
import ManageCategoriesDialog from '@/components/expenses/ManageCategoriesDialog';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Receipt, Image, Filter, Tag } from 'lucide-react';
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

const ExpensesManagement: React.FC = () => {
  const { data: expenses, isLoading } = useExpenses(null);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [selectedExpense, setSelectedExpense] = useState<ExpenseWithDetails | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [showCategories, setShowCategories] = useState(false);

  const filtered = expenses?.filter(e =>
    statusFilter === 'all' ? true : e.status === statusFilter
  );

  const totalAmount = filtered?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;

  return (
    <div className="p-4 space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">إدارة المصاريف</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowCategories(true)}>
            <Tag className="w-4 h-4 ml-1" />
            التصنيفات
          </Button>
          <Badge variant="outline" className="text-base px-3 py-1">
            {totalAmount.toLocaleString('ar-DZ')} دج
          </Badge>
        </div>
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
          {filtered?.map(expense => {
            const status = STATUS_MAP[expense.status] || STATUS_MAP.pending;
            return (
              <Card
                key={expense.id}
                className={`p-4 space-y-2 ${expense.status === 'pending' ? 'cursor-pointer hover:bg-muted/50 transition-colors' : ''}`}
                onClick={() => {
                  if (expense.status === 'pending') {
                    setSelectedExpense(expense);
                    setShowReview(true);
                  }
                }}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-lg">{Number(expense.amount).toLocaleString('ar-DZ')} دج</span>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{expense.category?.name}</p>
                    <p className="text-xs text-muted-foreground">👤 {expense.worker?.full_name}</p>
                  </div>
                  <div className="text-left text-xs text-muted-foreground">
                    {format(new Date(expense.expense_date), 'dd MMM yyyy', { locale: ar })}
                  </div>
                </div>
                {expense.description && (
                  <p className="text-sm text-foreground/80">{expense.description}</p>
                )}
                {expense.receipt_url && (
                  <span className="inline-flex items-center gap-1 text-xs text-primary">
                    <Image className="w-3 h-3" />
                    يحتوي على إيصال
                  </span>
                )}
                {expense.status === 'rejected' && expense.rejection_reason && (
                  <p className="text-xs text-destructive bg-destructive/10 p-2 rounded">
                    سبب الرفض: {expense.rejection_reason}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ReviewExpenseDialog
        expense={selectedExpense}
        open={showReview}
        onOpenChange={setShowReview}
      />

      <ManageCategoriesDialog
        open={showCategories}
        onOpenChange={setShowCategories}
      />
    </div>
  );
};

export default ExpensesManagement;
