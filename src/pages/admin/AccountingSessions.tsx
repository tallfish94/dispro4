import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Calculator, User, Calendar, ClipboardList, TrendingUp, TrendingDown, Banknote, ArrowDownCircle, CreditCard, AlertTriangle, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAccountingSessions, AccountingSession, AccountingSessionItem } from '@/hooks/useAccountingSessions';
import CreateSessionDialog from '@/components/accounting/CreateSessionDialog';
import SessionDetailsDialog from '@/components/accounting/SessionDetailsDialog';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

const fmt = (n: number) => n.toLocaleString();

const getItemAmount = (items: AccountingSessionItem[] | undefined, type: string, field: 'expected_amount' | 'actual_amount' = 'actual_amount') => {
  if (!items) return 0;
  const item = items.find(i => i.item_type === type);
  return item ? Number(item[field]) : 0;
};

const AccountingSessions: React.FC = () => {
  const { t } = useLanguage();
  const { activeBranch } = useAuth();
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [preselectedWorkerId, setPreselectedWorkerId] = useState('');
  const [selectedSession, setSelectedSession] = useState<AccountingSession | null>(null);
  const [workers, setWorkers] = useState<{ id: string; full_name: string }[]>([]);
  const [loadingWorkers, setLoadingWorkers] = useState(true);

  const { data: sessions, isLoading } = useAccountingSessions({ status: statusFilter });

  // Fetch workers
  useEffect(() => {
    const fetchWorkers = async () => {
      setLoadingWorkers(true);
      let query = supabase.from('workers_safe').select('id, full_name').eq('is_active', true);
      if (activeBranch?.id) query = query.eq('branch_id', activeBranch.id);
      const { data } = await query;
      setWorkers((data || []).map(w => ({ id: w.id!, full_name: w.full_name! })));
      setLoadingWorkers(false);
    };
    fetchWorkers();
  }, [activeBranch?.id]);

  const handleWorkerClick = (workerId: string) => {
    setPreselectedWorkerId(workerId);
    setShowCreate(true);
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'open': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'disputed': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default: return '';
    }
  };

  if (isLoading && loadingWorkers) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Calculator className="w-5 h-5 text-primary" />
        {t('accounting.title')}
      </h2>

      {/* Worker Buttons Grid */}
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t('accounting.select_worker')}</p>
        {loadingWorkers ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {workers.map(worker => (
              <Button
                key={worker.id}
                variant="outline"
                className="h-auto py-3 px-4 flex items-center gap-2 justify-start"
                onClick={() => handleWorkerClick(worker.id)}
              >
                <User className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm font-medium text-wrap text-start">{worker.full_name}</span>
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Filter */}
      <div className="flex items-center justify-between pt-2 border-t">
        <p className="text-sm font-medium">{t('accounting.previous_sessions')}</p>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.all')}</SelectItem>
            <SelectItem value="open">{t('accounting.status_open')}</SelectItem>
            <SelectItem value="completed">{t('accounting.status_completed')}</SelectItem>
            <SelectItem value="disputed">{t('accounting.status_disputed')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sessions List */}
      {!sessions || sessions.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">{t('accounting.no_sessions')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {sessions.map(session => {
            const totalSales = getItemAmount(session.items, 'total_sales');
            const physicalCashExpected = getItemAmount(session.items, 'physical_cash', 'expected_amount');
            const physicalCashActual = getItemAmount(session.items, 'physical_cash', 'actual_amount');
            const newDebts = getItemAmount(session.items, 'new_debts');
            const debtCollections = getItemAmount(session.items, 'debt_collections_total');
            const expenses = getItemAmount(session.items, 'expenses');
            const cashDiff = physicalCashActual - physicalCashExpected;

            return (
              <Card
                key={session.id}
                className="cursor-pointer hover:shadow-md transition-shadow active:scale-[0.99]"
                onClick={() => setSelectedSession(session)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="font-bold">{session.worker?.full_name}</span>
                    </div>
                    <Badge className={statusColor(session.status)}>
                      {t(`accounting.status_${session.status}`)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    <span>{format(new Date(session.session_date), 'dd/MM/yyyy')}</span>
                    <span>•</span>
                    <span>{t('accounting.period')}: {format(new Date(session.period_start), 'dd/MM HH:mm')} → {format(new Date(session.period_end), 'dd/MM HH:mm')}</span>
                  </div>

                  {/* Collapsible Financial Summary */}
                  {session.items && session.items.length > 0 && (
                    <Collapsible>
                      <CollapsibleTrigger
                        className="w-full flex items-center justify-center gap-1 pt-2 mt-2 border-t text-xs text-muted-foreground hover:text-foreground transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ChevronDown className="w-3.5 h-3.5 transition-transform [[data-state=open]>&]:rotate-180" />
                        <span>{t('accounting.financial_summary') || 'ملخص مالي'}</span>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="grid grid-cols-3 gap-1.5 pt-2">
                          <MiniStat icon={<TrendingUp className="w-3 h-3" />} label={t('accounting.total_sales')} value={totalSales} />
                          <MiniStat icon={<Banknote className="w-3 h-3" />} label={t('accounting.physical_cash')} value={physicalCashActual} color="green" />
                          <MiniStat icon={<TrendingDown className="w-3 h-3" />} label={t('accounting.new_debts')} value={newDebts} color="red" />
                          <MiniStat icon={<ArrowDownCircle className="w-3 h-3" />} label={t('accounting.debt_collections')} value={debtCollections} color="orange" />
                          <MiniStat icon={<CreditCard className="w-3 h-3" />} label={t('accounting.expenses')} value={expenses} />
                          <div className={`rounded p-1.5 text-center ${cashDiff >= 0 ? 'bg-green-50 dark:bg-green-900/10' : 'bg-destructive/10'}`}>
                            <p className="text-[9px] text-muted-foreground flex items-center justify-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              {cashDiff >= 0 ? t('accounting.surplus') || 'فائض' : t('accounting.deficit') || 'عجز'}
                            </p>
                            <p className={`text-xs font-bold ${cashDiff >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                              {cashDiff >= 0 ? '+' : ''}{fmt(cashDiff)}
                            </p>
                          </div>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  )}

                  {session.notes && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">{session.notes}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreateSessionDialog
        open={showCreate}
        onOpenChange={(open) => {
          setShowCreate(open);
          if (!open) setPreselectedWorkerId('');
        }}
        preselectedWorkerId={preselectedWorkerId}
      />

      {selectedSession && (
        <SessionDetailsDialog
          open={!!selectedSession}
          onOpenChange={(open) => !open && setSelectedSession(null)}
          session={selectedSession}
        />
      )}
    </div>
  );
};

// Mini stat for session card
const MiniStat: React.FC<{ icon: React.ReactNode; label: string; value: number; color?: string }> = ({ icon, label, value, color }) => (
  <div className="rounded bg-muted/50 p-1.5 text-center">
    <p className="text-[9px] text-muted-foreground flex items-center justify-center gap-0.5">
      {icon}
      {label}
    </p>
    <p className={`text-xs font-bold ${
      color === 'green' ? 'text-green-600' :
      color === 'red' ? 'text-destructive' :
      color === 'orange' ? 'text-orange-600' :
      ''
    }`}>
      {fmt(value)}
    </p>
  </div>
);

export default AccountingSessions;
