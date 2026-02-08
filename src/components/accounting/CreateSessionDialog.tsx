import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Calculator } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionCalculations, SessionCalculations } from '@/hooks/useSessionCalculations';
import { useCreateSession } from '@/hooks/useAccountingSessions';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format, subDays } from 'date-fns';
import ProductStockSummary from './ProductStockSummary';

interface CreateSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ItemRow {
  type: string;
  label: string;
  expected: number;
  actual: string;
  notes: string;
}

const ITEM_TYPES = ['sales', 'cash', 'debts', 'debt_collections', 'returns', 'expenses'] as const;

const CreateSessionDialog: React.FC<CreateSessionDialogProps> = ({ open, onOpenChange }) => {
  const { t, dir } = useLanguage();
  const { activeBranch } = useAuth();
  const createSession = useCreateSession();

  const [workers, setWorkers] = useState<{ id: string; full_name: string }[]>([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [periodStart, setPeriodStart] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [periodEnd, setPeriodEnd] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [sessionNotes, setSessionNotes] = useState('');
  const [items, setItems] = useState<ItemRow[]>([]);

  const calcParams = selectedWorkerId && periodStart && periodEnd
    ? { workerId: selectedWorkerId, branchId: activeBranch?.id, periodStart, periodEnd }
    : null;

  const { data: calculations, isLoading: calcLoading } = useSessionCalculations(calcParams);

  // Fetch workers
  useEffect(() => {
    if (!open) return;
    const fetchWorkers = async () => {
      let query = supabase.from('workers_safe').select('id, full_name').eq('is_active', true);
      if (activeBranch?.id) query = query.eq('branch_id', activeBranch.id);
      const { data } = await query;
      setWorkers((data || []).map(w => ({ id: w.id!, full_name: w.full_name! })));
    };
    fetchWorkers();
  }, [open, activeBranch?.id]);

  // Update items when calculations arrive
  useEffect(() => {
    if (!calculations) return;
    const labelMap: Record<string, string> = {
      sales: t('accounting.total_sales'),
      cash: t('accounting.cash_received'),
      debts: t('accounting.new_debts'),
      debt_collections: t('accounting.debt_collections'),
      returns: t('accounting.returns'),
      expenses: t('accounting.expenses'),
    };
    const calcMap: Record<string, number> = {
      sales: calculations.totalSales,
      cash: calculations.cashReceived,
      debts: calculations.newDebts,
      debt_collections: calculations.debtCollections,
      returns: calculations.returns,
      expenses: calculations.expenses,
    };
    setItems(ITEM_TYPES.map(type => ({
      type,
      label: labelMap[type] || type,
      expected: calcMap[type] || 0,
      actual: String(calcMap[type] || 0),
      notes: '',
    })));
  }, [calculations, t]);

  const updateItem = (index: number, field: 'actual' | 'notes', value: string) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const totalDifference = items.reduce((sum, item) => {
    const diff = Number(item.actual) - item.expected;
    // For expenses: actual > expected means worker spent more (negative for company)
    // For sales/cash: actual < expected means deficit
    return sum + diff;
  }, 0);

  const handleSubmit = async () => {
    if (!selectedWorkerId) { toast.error('اختر العامل'); return; }

    try {
      await createSession.mutateAsync({
        worker_id: selectedWorkerId,
        period_start: periodStart,
        period_end: periodEnd,
        notes: sessionNotes || undefined,
        items: items.map(item => ({
          item_type: item.type,
          expected_amount: item.expected,
          actual_amount: Number(item.actual) || 0,
          notes: item.notes || undefined,
        })),
      });
      toast.success(t('accounting.session_created'));
      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const resetForm = () => {
    setSelectedWorkerId('');
    setSessionNotes('');
    setItems([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] p-0 gap-0 overflow-hidden" dir={dir}>
        <DialogHeader className="p-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            {t('accounting.new_session')}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-6rem)] px-4 py-3">
          <div className="space-y-4">
            {/* Worker Selection */}
            <div className="space-y-2">
              <Label>{t('nav.workers')}</Label>
              <Select value={selectedWorkerId} onValueChange={setSelectedWorkerId}>
                <SelectTrigger><SelectValue placeholder={t('accounting.select_worker')} /></SelectTrigger>
                <SelectContent>
                  {workers.map(w => (
                    <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Period */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">{t('accounting.period_start')}</Label>
                <Input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t('accounting.period_end')}</Label>
                <Input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} />
              </div>
            </div>

            {/* Loading indicator */}
            {calcLoading && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="mr-2 text-sm text-muted-foreground">{t('accounting.calculating')}</span>
              </div>
            )}

            {/* Items */}
            {items.length > 0 && (
              <div className="space-y-3">
                <Label className="text-base font-semibold">{t('accounting.items')}</Label>
                {items.map((item, index) => (
                  <div key={item.type} className="border rounded-lg p-3 space-y-2">
                    <p className="font-medium text-sm">{item.label}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">{t('accounting.expected')}</Label>
                        <div className="bg-muted/50 rounded p-2 text-sm font-mono">
                          {item.expected.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">{t('accounting.actual')}</Label>
                        <Input
                          type="number"
                          value={item.actual}
                          onChange={e => updateItem(index, 'actual', e.target.value)}
                          className="h-9"
                        />
                      </div>
                    </div>
                    {Number(item.actual) !== item.expected && (
                      <div className={`text-xs font-bold ${Number(item.actual) - item.expected > 0 ? 'text-green-600' : 'text-destructive'}`}>
                        {t('accounting.difference')}: {(Number(item.actual) - item.expected).toLocaleString()}
                      </div>
                    )}
                    <Input
                      placeholder={t('common.notes')}
                      value={item.notes}
                      onChange={e => updateItem(index, 'notes', e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                ))}

                {/* Total Difference */}
                <div className={`border-2 rounded-lg p-3 text-center ${totalDifference >= 0 ? 'border-green-300 bg-green-50' : 'border-destructive/30 bg-destructive/5'}`}>
                  <p className="text-sm text-muted-foreground">{t('accounting.total_difference')}</p>
                  <p className={`text-2xl font-bold ${totalDifference >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                    {totalDifference >= 0 ? '+' : ''}{totalDifference.toLocaleString()} DA
                  </p>
                </div>
              </div>
            )}

            {/* Product Stock Tracking */}
            {selectedWorkerId && periodStart && periodEnd && (
              <div className="border rounded-lg p-3">
                <ProductStockSummary
                  workerId={selectedWorkerId}
                  branchId={activeBranch?.id}
                  periodStart={periodStart}
                  periodEnd={periodEnd}
                />
              </div>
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
              disabled={createSession.isPending || !selectedWorkerId || items.length === 0}
            >
              {createSession.isPending && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
              {t('accounting.save_session')}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default CreateSessionDialog;
