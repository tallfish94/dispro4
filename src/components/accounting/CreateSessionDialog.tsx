import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Calculator, Receipt, Banknote, CreditCard, ArrowDownCircle, ArrowUpCircle, Wallet, TrendingDown, Coins, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionCalculations, SessionCalculations } from '@/hooks/useSessionCalculations';
import { useCreateSession, useUpdateFullSession, AccountingSession, AccountingSessionItem } from '@/hooks/useAccountingSessions';
import { useCreateWorkerDebt } from '@/hooks/useWorkerDebts';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import ProductStockSummary from './ProductStockSummary';
import SalesDetailsSummary from './SalesDetailsSummary';

interface CreateSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedWorkerId?: string;
  editSession?: AccountingSession | null;
}

const fmt = (n: number) => n.toLocaleString();

const CreateSessionDialog: React.FC<CreateSessionDialogProps> = ({ open, onOpenChange, preselectedWorkerId, editSession }) => {
  const { t, dir } = useLanguage();
  const { activeBranch } = useAuth();
  const createSession = useCreateSession();
  const updateSession = useUpdateFullSession();
  const createWorkerDebt = useCreateWorkerDebt();
  const [deficitRegistered, setDeficitRegistered] = useState(false);
  const nowLocal = () => {
    const now = new Date();
    // Algeria UTC+1
    const algeriaOffset = 1 * 60;
    const localMs = now.getTime() + (algeriaOffset + now.getTimezoneOffset()) * 60000;
    const d = new Date(localMs);
    return format(d, "yyyy-MM-dd'T'HH:mm");
  };
  const todayStart = () => format(new Date(), "yyyy-MM-dd") + 'T00:00';
  const [periodStart, setPeriodStart] = useState(todayStart());
  const [periodEnd, setPeriodEnd] = useState(nowLocal());
  const [sessionNotes, setSessionNotes] = useState('');
  const [actualCash, setActualCash] = useState('');
  const [coinAmount, setCoinAmount] = useState('');

  const isEditMode = !!editSession;
  const selectedWorkerId = editSession?.worker_id || preselectedWorkerId || '';

  useEffect(() => {
    if (open) {
      if (editSession) {
        // Ensure edit values have time component
        const ps = editSession.period_start.includes('T') ? editSession.period_start.slice(0, 16) : editSession.period_start + 'T00:00';
        const pe = editSession.period_end.includes('T') ? editSession.period_end.slice(0, 16) : editSession.period_end + 'T23:59';
        setPeriodStart(ps);
        setPeriodEnd(pe);
        setSessionNotes(editSession.notes || '');
        const cashItem = editSession.items?.find(i => i.item_type === 'physical_cash');
        const coinItem = editSession.items?.find(i => i.item_type === 'coin_amount');
        setActualCash(cashItem ? String(Number(cashItem.actual_amount)) : '');
        setCoinAmount(coinItem ? String(Number(coinItem.actual_amount)) : '');
      } else {
        // Fetch last session for this worker to set periodStart after it
        const fetchLastSession = async () => {
          if (!selectedWorkerId) return;
          const { data } = await supabase
            .from('accounting_sessions')
            .select('completed_at, period_end')
            .eq('worker_id', selectedWorkerId)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false })
            .limit(1);
          
          if (data && data.length > 0) {
            // Use the later of completed_at and period_end to avoid overlap
            const ca = data[0].completed_at ? new Date(data[0].completed_at) : null;
            const pe = data[0].period_end ? new Date(data[0].period_end) : null;
            let refDate: Date | null = null;
            if (ca && pe && !isNaN(ca.getTime()) && !isNaN(pe.getTime())) {
              refDate = ca.getTime() > pe.getTime() ? ca : pe;
            } else {
              refDate = (ca && !isNaN(ca.getTime())) ? ca : (pe && !isNaN(pe.getTime())) ? pe : null;
            }

            if (refDate) {
              const algeriaOffset = 1 * 60;
              const localMs = refDate.getTime() + (algeriaOffset + refDate.getTimezoneOffset()) * 60000;
              const localDate = new Date(localMs);
              setPeriodStart(format(localDate, "yyyy-MM-dd'T'HH:mm"));
            } else {
              setPeriodStart(todayStart());
            }
          } else {
            setPeriodStart(todayStart());
          }
        };
        fetchLastSession();
        setPeriodEnd(nowLocal());
        setSessionNotes('');
        setActualCash('');
        setCoinAmount('');
      }
      setDeficitRegistered(false);
      setIsSubmitting(false);
    }
  }, [open, editSession, selectedWorkerId]);

  const calcParams = selectedWorkerId && periodStart && periodEnd
    ? { workerId: selectedWorkerId, branchId: activeBranch?.id, periodStart, periodEnd }
    : null;

  const { data: calc, isLoading: calcLoading } = useSessionCalculations(calcParams);

  useEffect(() => {
    if (calc && !isEditMode) {
      setActualCash(String(calc.physicalCash));
    }
  }, [calc, isEditMode]);

  const cashDifference = calc ? Number(actualCash || 0) - calc.physicalCash : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedWorkerId || !calc || isSubmitting) { toast.error('اختر العامل'); return; }

    setIsSubmitting(true);
    try {
      const items = [
        { item_type: 'total_sales', expected_amount: calc.totalSales, actual_amount: calc.totalSales },
        { item_type: 'total_paid', expected_amount: calc.totalPaid, actual_amount: calc.totalPaid },
        { item_type: 'new_debts', expected_amount: calc.newDebts, actual_amount: calc.newDebts },
        { item_type: 'invoice1_total', expected_amount: calc.invoice1.total, actual_amount: calc.invoice1.total },
        { item_type: 'invoice1_check', expected_amount: calc.invoice1.check, actual_amount: calc.invoice1.check },
        { item_type: 'invoice1_transfer', expected_amount: calc.invoice1.transfer, actual_amount: calc.invoice1.transfer },
        { item_type: 'invoice1_receipt', expected_amount: calc.invoice1.receipt, actual_amount: calc.invoice1.receipt },
        { item_type: 'invoice1_espace_cash', expected_amount: calc.invoice1.espaceCash, actual_amount: calc.invoice1.espaceCash },
        { item_type: 'invoice2_cash', expected_amount: calc.invoice2.cash, actual_amount: calc.invoice2.cash },
        { item_type: 'debt_collections_total', expected_amount: calc.debtCollections.total, actual_amount: calc.debtCollections.total },
        { item_type: 'debt_collections_cash', expected_amount: calc.debtCollections.cash, actual_amount: calc.debtCollections.cash },
        { item_type: 'debt_collections_check', expected_amount: calc.debtCollections.check, actual_amount: calc.debtCollections.check },
        { item_type: 'debt_collections_transfer', expected_amount: calc.debtCollections.transfer, actual_amount: calc.debtCollections.transfer },
        { item_type: 'debt_collections_receipt', expected_amount: calc.debtCollections.receipt, actual_amount: calc.debtCollections.receipt },
        { item_type: 'physical_cash', expected_amount: calc.physicalCash, actual_amount: Number(actualCash || 0) },
        { item_type: 'coin_amount', expected_amount: 0, actual_amount: Number(coinAmount || 0) },
        { item_type: 'expenses', expected_amount: calc.expenses, actual_amount: calc.expenses },
      ];

      if (isEditMode && editSession) {
        await updateSession.mutateAsync({
          session_id: editSession.id,
          period_start: periodStart,
          period_end: periodEnd,
          notes: sessionNotes || undefined,
          items,
        });
        toast.success(t('accounting.session_updated') || 'تم تحديث الجلسة بنجاح');
      } else {
        await createSession.mutateAsync({
          worker_id: selectedWorkerId,
          period_start: periodStart,
          period_end: periodEnd,
          notes: sessionNotes || undefined,
          items,
        });
        toast.success(t('accounting.session_created'));
      }
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] p-0 gap-0 overflow-hidden" dir={dir}>
        <DialogHeader className="p-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            {isEditMode ? (t('accounting.edit_session') || 'تعديل الجلسة') : t('accounting.new_session')}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-6rem)] px-4 py-3">
          <div className="space-y-4">
            {/* Period */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">{t('accounting.period_start')}</Label>
                <Input type="datetime-local" value={periodStart} onChange={e => setPeriodStart(e.target.value)} className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t('accounting.period_end')}</Label>
                <Input type="datetime-local" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} className="text-xs" />
              </div>
            </div>

            {calcLoading && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="mr-2 text-sm text-muted-foreground">{t('accounting.calculating')}</span>
              </div>
            )}

            {calc && (
              <div className="space-y-4">
                {/* === Section 1: Total Sales === */}
                <SectionCard
                  icon={<ArrowUpCircle className="w-4 h-4 text-primary" />}
                  title={t('accounting.total_sales')}
                  value={calc.totalSales}
                  highlight
                />

                {/* === Section 2: Paid vs Debts === */}
                <div className="grid grid-cols-2 gap-2">
                  <SectionCard
                    icon={<Banknote className="w-3.5 h-3.5 text-green-600" />}
                    title={t('accounting.total_paid')}
                    value={calc.totalPaid}
                    color="green"
                    small
                  />
                  <SectionCard
                    icon={<TrendingDown className="w-3.5 h-3.5 text-destructive" />}
                    title={t('accounting.new_debts')}
                    value={calc.newDebts}
                    color="red"
                    small
                  />
                </div>

                {/* === Section 3: Invoice 1 Breakdown === */}
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <Receipt className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-sm">{t('accounting.invoice1')}</span>
                    <span className="ms-auto font-bold text-sm text-blue-600">{fmt(calc.invoice1.total)} DA</span>
                  </div>
                  <PaymentRow label={t('accounting.method_check')} value={calc.invoice1.check} />
                  <PaymentRow label={t('accounting.method_transfer')} value={calc.invoice1.transfer} />
                  <PaymentRow label={t('accounting.method_receipt')} value={calc.invoice1.receipt} />
                  <PaymentRow label={t('accounting.method_espace_cash')} value={calc.invoice1.espaceCash} highlight />
                </div>

                {/* === Section 4: Invoice 2 Breakdown === */}
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <Banknote className="w-4 h-4 text-emerald-600" />
                    <span className="font-semibold text-sm">{t('accounting.invoice2')}</span>
                    <span className="ms-auto font-bold text-sm text-emerald-600">{fmt(calc.invoice2.total)} DA</span>
                  </div>
                  <PaymentRow label={t('accounting.method_direct_cash')} value={calc.invoice2.cash} highlight />
                </div>

                {/* === Section 5: Debt Collections === */}
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <ArrowDownCircle className="w-4 h-4 text-orange-600" />
                    <span className="font-semibold text-sm">{t('accounting.debt_collections')}</span>
                    <span className="ms-auto font-bold text-sm text-orange-600">{fmt(calc.debtCollections.total)} DA</span>
                  </div>
                  <PaymentRow label={t('accounting.method_cash')} value={calc.debtCollections.cash} highlight />
                  <PaymentRow label={t('accounting.method_check')} value={calc.debtCollections.check} />
                  <PaymentRow label={t('accounting.method_transfer')} value={calc.debtCollections.transfer} />
                  <PaymentRow label={t('accounting.method_receipt')} value={calc.debtCollections.receipt} />
                </div>

                {/* === Section 6: Physical Cash (Most Important) === */}
                <div className="border-2 border-primary rounded-lg p-3 space-y-3 bg-primary/5">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-primary" />
                    <span className="font-bold text-sm">{t('accounting.physical_cash')}</span>
                  </div>

                  {/* Breakdown of what makes up physical cash */}
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>{t('accounting.invoice2')} ({t('accounting.method_direct_cash')})</span>
                      <span>{fmt(calc.invoice2.cash)} DA</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>{t('accounting.invoice1')} ({t('accounting.method_espace_cash')})</span>
                      <span>{fmt(calc.invoice1.espaceCash)} DA</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>{t('accounting.debt_collections')} ({t('accounting.method_cash')})</span>
                      <span>{fmt(calc.debtCollections.cash)} DA</span>
                    </div>
                    <div className="flex justify-between text-destructive">
                      <span>{t('accounting.expenses')} ({t('accounting.method_cash')})</span>
                      <span>-{fmt(calc.cashExpenses)} DA</span>
                    </div>
                    <div className="border-t pt-1 flex justify-between font-bold text-sm">
                      <span>{t('accounting.expected')}</span>
                      <span className="text-primary">{fmt(calc.physicalCash)} DA</span>
                    </div>
                  </div>

                  {/* Actual cash input */}
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">{t('accounting.actual_cash_received')}</Label>
                    <Input
                      type="number"
                      value={actualCash}
                      onChange={e => setActualCash(e.target.value)}
                      className="h-10 text-lg font-bold text-center"
                      placeholder="0"
                    />
                  </div>

                  {/* Difference */}
                  {actualCash !== '' && (
                    <div className={`rounded-lg p-2 text-center ${cashDifference >= 0 ? 'bg-green-100 dark:bg-green-900/20' : 'bg-destructive/10'}`}>
                      <p className="text-xs text-muted-foreground">{t('accounting.difference')}</p>
                      <p className={`text-xl font-bold ${cashDifference >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                        {cashDifference >= 0 ? '+' : ''}{fmt(cashDifference)} DA
                      </p>
                    </div>
                  )}

                  {/* Deficit Button */}
                  {actualCash !== '' && cashDifference < 0 && !deficitRegistered && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      className="w-full text-xs"
                      onClick={async () => {
                        try {
                          await createWorkerDebt.mutateAsync({
                            worker_id: selectedWorkerId,
                            amount: Math.abs(cashDifference),
                            debt_type: 'deficit',
                            session_id: undefined,
                            description: `عجز جلسة محاسبة ${format(new Date(), 'dd/MM/yyyy')}`,
                          });
                          setDeficitRegistered(true);
                          toast.success('تم تسجيل العجز كدين على العامل');
                        } catch {
                          toast.error('خطأ في تسجيل العجز');
                        }
                      }}
                      disabled={createWorkerDebt.isPending}
                    >
                      {createWorkerDebt.isPending ? (
                        <Loader2 className="w-3 h-3 animate-spin ml-1" />
                      ) : (
                        <AlertTriangle className="w-3 h-3 ml-1" />
                      )}
                      تسجيل العجز كدين على العامل ({fmt(Math.abs(cashDifference))} DA)
                    </Button>
                  )}
                  {deficitRegistered && (
                    <p className="text-xs text-center text-green-600 font-medium">✓ تم تسجيل العجز كدين على العامل</p>
                  )}

                  {/* Coin amount (الصرف) */}
                  <div className="space-y-1 border-t pt-3">
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-muted-foreground" />
                      <Label className="text-xs font-medium">{t('accounting.coin_amount')}</Label>
                    </div>
                    <Input
                      type="number"
                      value={coinAmount}
                      onChange={e => setCoinAmount(e.target.value)}
                      onFocus={e => e.target.select()}
                      className="h-9 text-center"
                      placeholder="0"
                    />
                    {coinAmount && Number(coinAmount) > 0 && actualCash !== '' && (
                      <p className="text-xs text-muted-foreground text-center">
                        {t('accounting.coin_amount')}: {fmt(Number(coinAmount))} DA — {t('accounting.method_cash')}: {fmt(Number(actualCash || 0) - Number(coinAmount))} DA
                      </p>
                    )}
                  </div>
                </div>

                {/* === Section 7: Expenses === */}
                <SectionCard
                  icon={<CreditCard className="w-4 h-4 text-muted-foreground" />}
                  title={t('accounting.expenses')}
                  value={calc.expenses}
                  small
                />

                {/* === Grand Summary === */}
                <div className="border-2 rounded-lg p-3 space-y-2 bg-muted/30">
                  <p className="font-bold text-sm text-center">{t('accounting.grand_summary')}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <SummaryItem label={t('accounting.total_sales')} value={calc.totalSales} />
                    <SummaryItem label={t('accounting.total_paid')} value={calc.totalPaid} color="green" />
                    <SummaryItem label={t('accounting.new_debts')} value={calc.newDebts} color="red" />
                    <SummaryItem label={t('accounting.debt_collections')} value={calc.debtCollections.total} color="orange" />
                    <SummaryItem label={t('accounting.physical_cash')} value={calc.physicalCash} color="primary" />
                    <SummaryItem label={t('accounting.expenses')} value={calc.expenses} />
                    <SummaryItem label={t('accounting.coin_amount')} value={Number(coinAmount || 0)} />
                  </div>
                </div>
              </div>
            )}

            {/* Sales & Product Tracking */}
            {selectedWorkerId && periodStart && periodEnd && (
              <>
                <div className="border rounded-lg p-3">
                  <ProductStockSummary
                    workerId={selectedWorkerId}
                    branchId={activeBranch?.id}
                    periodStart={periodStart}
                    periodEnd={periodEnd}
                  />
                </div>
                <div className="border rounded-lg p-3">
                  <SalesDetailsSummary
                    workerId={selectedWorkerId}
                    periodStart={periodStart}
                    periodEnd={periodEnd}
                  />
                </div>
              </>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <Label>{t('common.notes')}</Label>
              <Textarea value={sessionNotes} onChange={e => setSessionNotes(e.target.value)} rows={2} />
            </div>

            {/* Submit */}
            <Button
              className="w-full"
              onClick={handleSubmit}
              disabled={isSubmitting || createSession.isPending || updateSession.isPending || !selectedWorkerId || !calc}
            >
              {(isSubmitting || createSession.isPending || updateSession.isPending) && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
              {isEditMode ? (t('accounting.update_session') || 'حفظ التعديلات') : t('accounting.save_session')}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

// === Helper Components ===

const SectionCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  value: number;
  color?: string;
  highlight?: boolean;
  small?: boolean;
}> = ({ icon, title, value, color, highlight, small }) => (
  <div className={`border rounded-lg p-3 ${highlight ? 'border-primary/30 bg-primary/5' : ''}`}>
    <div className="flex items-center gap-2">
      {icon}
      <span className={`font-medium ${small ? 'text-xs' : 'text-sm'}`}>{title}</span>
    </div>
    <p className={`font-bold mt-1 ${small ? 'text-lg' : 'text-2xl'} ${
      color === 'green' ? 'text-green-600' : 
      color === 'red' ? 'text-destructive' : 
      color === 'orange' ? 'text-orange-600' : 
      'text-primary'
    }`}>
      {fmt(value)} DA
    </p>
  </div>
);

const PaymentRow: React.FC<{ label: string; value: number; highlight?: boolean }> = ({ label, value, highlight }) => (
  <div className={`flex items-center justify-between text-xs py-1 px-2 rounded ${highlight ? 'bg-amber-50 dark:bg-amber-900/10 font-medium' : ''}`}>
    <span className="text-muted-foreground">{label}</span>
    <span className={`font-bold ${value > 0 ? '' : 'text-muted-foreground/50'}`}>
      {fmt(value)} DA
    </span>
  </div>
);

const SummaryItem: React.FC<{ label: string; value: number; color?: string }> = ({ label, value, color }) => (
  <div className="text-center p-1.5 bg-background rounded">
    <p className="text-muted-foreground text-[10px]">{label}</p>
    <p className={`font-bold text-sm ${
      color === 'green' ? 'text-green-600' :
      color === 'red' ? 'text-destructive' :
      color === 'orange' ? 'text-orange-600' :
      color === 'primary' ? 'text-primary' :
      ''
    }`}>
      {fmt(value)}
    </p>
  </div>
);

export default CreateSessionDialog;
