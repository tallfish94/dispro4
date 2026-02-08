import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banknote, CreditCard, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatNumber } from '@/utils/formatters';

interface DeliveryPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderTotal: number;
  customerName: string;
  onConfirm: (data: {
    paidAmount: number;
    remainingAmount: number;
    paymentMethod: string;
    notes?: string;
    isFullPayment: boolean;
  }) => Promise<void>;
}

const DeliveryPaymentDialog: React.FC<DeliveryPaymentDialogProps> = ({
  open,
  onOpenChange,
  orderTotal,
  customerName,
  onConfirm,
}) => {
  const { t, language, dir } = useLanguage();
  const [paymentMode, setPaymentMode] = useState<'full' | 'partial'>('full');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const remainingAmount = useMemo(() => {
    if (paymentMode === 'full') return 0;
    const paid = Number(paidAmount) || 0;
    return Math.max(0, orderTotal - paid);
  }, [paymentMode, paidAmount, orderTotal]);

  const handleConfirm = async () => {
    const paid = paymentMode === 'full' ? orderTotal : (Number(paidAmount) || 0);
    if (paymentMode === 'partial' && paid <= 0) return;

    setIsSubmitting(true);
    try {
      await onConfirm({
        paidAmount: paid,
        remainingAmount: orderTotal - paid,
        paymentMethod,
        notes: notes || undefined,
        isFullPayment: paymentMode === 'full',
      });
      // Reset
      setPaymentMode('full');
      setPaidAmount('');
      setPaymentMethod('cash');
      setNotes('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setPaymentMode('full');
      setPaidAmount('');
      setPaymentMethod('cash');
      setNotes('');
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm" dir={dir}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="w-5 h-5" />
            {t('debts.payment_confirmation')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer & Total */}
          <div className="bg-muted/50 rounded-lg p-3 space-y-1">
            <p className="text-sm text-muted-foreground">{customerName}</p>
            <p className="text-2xl font-bold">
              {formatNumber(orderTotal, language)} {t('common.currency')}
            </p>
          </div>

          {/* Payment mode selection */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={paymentMode === 'full' ? 'default' : 'outline'}
              className="h-12"
              onClick={() => setPaymentMode('full')}
            >
              <CheckCircle className="w-4 h-4 me-2" />
              {t('debts.full_payment')}
            </Button>
            <Button
              type="button"
              variant={paymentMode === 'partial' ? 'default' : 'outline'}
              className="h-12"
              onClick={() => setPaymentMode('partial')}
            >
              <CreditCard className="w-4 h-4 me-2" />
              {t('debts.partial_payment')}
            </Button>
          </div>

          {/* Partial payment input */}
          {paymentMode === 'partial' && (
            <div className="space-y-3">
              <div>
                <Label>{t('debts.paid_amount')}</Label>
                <Input
                  type="number"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0"
                  min="0"
                  max={orderTotal}
                  className="text-lg font-bold h-12"
                />
              </div>

              {remainingAmount > 0 && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-destructive">
                      {t('debts.remaining_as_debt')}
                    </p>
                    <p className="text-lg font-bold text-destructive">
                      {formatNumber(remainingAmount, language)} {t('common.currency')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Payment method */}
          <div>
            <Label>{t('debts.payment_method')}</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">{t('debts.method_cash')}</SelectItem>
                <SelectItem value="check">{t('debts.method_check')}</SelectItem>
                <SelectItem value="transfer">{t('debts.method_transfer')}</SelectItem>
                <SelectItem value="receipt">{t('debts.method_receipt')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div>
            <Label>{t('common.notes')} ({t('common.optional')})</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {/* Confirm button */}
          <Button
            className="w-full h-12 text-base"
            onClick={handleConfirm}
            disabled={isSubmitting || (paymentMode === 'partial' && (!paidAmount || Number(paidAmount) <= 0))}
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-5 h-5 me-2" />
                {paymentMode === 'full'
                  ? t('debts.confirm_full_payment')
                  : t('debts.confirm_and_record_debt')}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeliveryPaymentDialog;
