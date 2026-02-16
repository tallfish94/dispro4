import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import QuickDayPicker from './QuickDayPicker';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useUpdateDebtPayment } from '@/hooks/useCustomerDebts';
import { toast } from 'sonner';

interface CollectDebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debtId: string;
  remainingAmount: number;
  customerName: string;
  defaultAmount?: number;
}

const CollectDebtDialog: React.FC<CollectDebtDialogProps> = ({
  open, onOpenChange, debtId, remainingAmount, customerName, defaultAmount,
}) => {
  const { t, dir } = useLanguage();
  const { workerId } = useAuth();
  const updatePayment = useUpdateDebtPayment();
  const [amount, setAmount] = useState(defaultAmount ? String(defaultAmount) : '');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [nextDueDate, setNextDueDate] = useState('');
  const [nextDueTime, setNextDueTime] = useState('');

  useEffect(() => {
    if (open) {
      setAmount(defaultAmount ? String(defaultAmount) : '');
    }
  }, [open, defaultAmount]);

  const numAmount = Number(amount) || 0;
  const isPartial = numAmount > 0 && numAmount < remainingAmount;

  const handleSubmit = async () => {
    if (!numAmount || numAmount <= 0) {
      toast.error(t('debts.paid_amount'));
      return;
    }
    if (numAmount > remainingAmount) {
      toast.error(`المبلغ أكبر من المتبقي (${remainingAmount})`);
      return;
    }

    try {
      await updatePayment.mutateAsync({
        debtId,
        amount: numAmount,
        workerId: workerId!,
        paymentMethod,
        notes: notes || undefined,
        nextDueDate: nextDueDate 
          ? (nextDueTime ? `${nextDueDate}T${nextDueTime}` : nextDueDate) 
          : undefined,
      });
      toast.success(t('debts.payment_success'));
      setAmount('');
      setNotes('');
      setNextDueDate('');
      setNextDueTime('');
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" dir={dir}>
        <DialogHeader>
          <DialogTitle>{t('debts.collect')} - {customerName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-sm text-muted-foreground">{t('debts.remaining')}</p>
            <p className="text-2xl font-bold text-destructive">{remainingAmount.toLocaleString()} DA</p>
          </div>

          <div className="space-y-2">
            <Label>{t('debts.paid_amount')}</Label>
            <Input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0"
              min={0}
              max={remainingAmount}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setAmount(String(remainingAmount))}
              >
                {t('debts.full_payment')} ({remainingAmount.toLocaleString()} DA)
              </Button>
            </div>
          </div>

          {numAmount > 0 && (
            <div className="space-y-2">
              <Label>{t('debts.payment_method')}</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{t('debts.method_cash')}</SelectItem>
                  <SelectItem value="check">{t('debts.method_check')}</SelectItem>
                  <SelectItem value="transfer">{t('debts.method_transfer')}</SelectItem>
                  <SelectItem value="receipt">{t('debts.method_receipt')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {isPartial && (
            <div className="space-y-3">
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
              {nextDueDate && (
                <div className="space-y-2">
                  <Label>{t('debts.next_due_time')}</Label>
                  <Input
                    type="time"
                    value={nextDueTime}
                    onChange={e => setNextDueTime(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">{t('debts.time_optional_hint')}</p>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>{t('common.notes')}</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={updatePayment.isPending || !amount || numAmount <= 0}
          >
            {updatePayment.isPending && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
            {t('debts.collect')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CollectDebtDialog;
