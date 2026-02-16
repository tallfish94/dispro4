import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Eye } from 'lucide-react';
import QuickDayPicker from './QuickDayPicker';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useUpdateDebtPayment } from '@/hooks/useCustomerDebts';
import { toast } from 'sonner';

interface VisitNoPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debtId: string;
  customerName: string;
}

const VisitNoPaymentDialog: React.FC<VisitNoPaymentDialogProps> = ({
  open, onOpenChange, debtId, customerName,
}) => {
  const { t, dir } = useLanguage();
  const { workerId } = useAuth();
  const updatePayment = useUpdateDebtPayment();
  const [nextDueDate, setNextDueDate] = useState('');
  const [nextDueTime, setNextDueTime] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = async () => {
    if (!nextDueDate) {
      toast.error('يجب تحديد تاريخ الزيارة القادمة');
      return;
    }
    if (!workerId) return;

    const dueDateValue = nextDueTime 
      ? `${nextDueDate}T${nextDueTime}` 
      : nextDueDate;

    try {
      await updatePayment.mutateAsync({
        debtId,
        amount: 0,
        workerId,
        paymentMethod: 'visit',
        notes: notes || 'زيارة بدون تحصيل',
        nextDueDate: dueDateValue,
      });
      toast.success(t('debts.visit_recorded'));
      setNextDueDate('');
      setNextDueTime('');
      setNotes('');
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" dir={dir}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5" />
            {t('debts.visit_no_payment')} - {customerName}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t('debts.quick_day_pick')}</Label>
            <QuickDayPicker onSelectDate={setNextDueDate} selectedDate={nextDueDate} />
          </div>

          <div className="space-y-2">
            <Label>{t('debts.next_due_date')}</Label>
            <Input
              type="date"
              value={nextDueDate}
              onChange={e => setNextDueDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div className="space-y-2">
            <Label>{t('debts.next_due_time')}</Label>
            <Input
              type="time"
              value={nextDueTime}
              onChange={e => setNextDueTime(e.target.value)}
              placeholder="--:--"
            />
            <p className="text-xs text-muted-foreground">{t('debts.time_optional_hint')}</p>
          </div>

          <div className="space-y-2">
            <Label>{t('common.notes')}</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="مثال: العميل طلب التأجيل لأسبوع..."
            />
          </div>

          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={updatePayment.isPending || !nextDueDate}
          >
            {updatePayment.isPending && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
            {t('debts.record_visit')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VisitNoPaymentDialog;
