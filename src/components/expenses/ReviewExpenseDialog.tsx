import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useUpdateExpenseStatus } from '@/hooks/useExpenses';
import { ExpenseWithDetails } from '@/types/expense';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface ReviewExpenseDialogProps {
  expense: ExpenseWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ReviewExpenseDialog: React.FC<ReviewExpenseDialogProps> = ({ expense, open, onOpenChange }) => {
  const updateStatus = useUpdateExpenseStatus();
  const [rejectionReason, setRejectionReason] = useState('');
  const [showReject, setShowReject] = useState(false);

  const handleApprove = async () => {
    if (!expense) return;
    await updateStatus.mutateAsync({ id: expense.id, status: 'approved' });
    onOpenChange(false);
  };

  const handleReject = async () => {
    if (!expense) return;
    await updateStatus.mutateAsync({
      id: expense.id,
      status: 'rejected',
      rejection_reason: rejectionReason,
    });
    setRejectionReason('');
    setShowReject(false);
    onOpenChange(false);
  };

  if (!expense) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>مراجعة المصروف</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="bg-muted p-3 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">المبلغ</span>
              <span className="font-bold">{Number(expense.amount).toLocaleString('ar-DZ')} دج</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">التصنيف</span>
              <span>{expense.category?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">العامل</span>
              <span>{expense.worker?.full_name}</span>
            </div>
            {expense.description && (
              <div>
                <span className="text-sm text-muted-foreground">الوصف:</span>
                <p className="text-sm mt-1">{expense.description}</p>
              </div>
            )}
            {expense.receipt_url && (
              <a
                href={expense.receipt_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline block"
              >
                عرض الإيصال
              </a>
            )}
          </div>

          {showReject ? (
            <div className="space-y-2">
              <Label>سبب الرفض</Label>
              <Textarea
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                placeholder="أدخل سبب الرفض..."
                rows={2}
              />
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleReject}
                  disabled={updateStatus.isPending}
                  className="flex-1"
                >
                  {updateStatus.isPending && <Loader2 className="w-4 h-4 animate-spin ml-1" />}
                  تأكيد الرفض
                </Button>
                <Button variant="outline" onClick={() => setShowReject(false)} className="flex-1">
                  إلغاء
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button onClick={handleApprove} disabled={updateStatus.isPending} className="flex-1">
                {updateStatus.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin ml-1" />
                ) : (
                  <CheckCircle className="w-4 h-4 ml-1" />
                )}
                قبول
              </Button>
              <Button variant="destructive" onClick={() => setShowReject(true)} className="flex-1">
                <XCircle className="w-4 h-4 ml-1" />
                رفض
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewExpenseDialog;
