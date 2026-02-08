import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Calendar, User } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSessionItems, AccountingSession } from '@/hooks/useAccountingSessions';
import { format } from 'date-fns';
import ProductStockSummary from './ProductStockSummary';
import SalesDetailsSummary from './SalesDetailsSummary';

interface SessionDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: AccountingSession;
}

const SessionDetailsDialog: React.FC<SessionDetailsDialogProps> = ({ open, onOpenChange, session }) => {
  const { t, dir } = useLanguage();
  const { data: items, isLoading } = useSessionItems(session.id);

  const statusColor = (s: string) => {
    switch (s) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'disputed': return 'bg-red-100 text-red-800';
      default: return '';
    }
  };

  const labelMap: Record<string, string> = {
    sales: t('accounting.total_sales'),
    cash: t('accounting.cash_received'),
    debts: t('accounting.new_debts'),
    debt_collections: t('accounting.debt_collections'),
    returns: t('accounting.returns'),
    expenses: t('accounting.expenses'),
  };

  const totalDiff = items?.reduce((sum, i) => sum + Number(i.difference), 0) || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] p-0 gap-0 overflow-hidden" dir={dir}>
        <DialogHeader className="p-4 pb-2 border-b">
          <DialogTitle>{t('accounting.session_details')}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-6rem)] px-4 py-3">
          <div className="space-y-4">
            {/* Session Info */}
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <Badge className={statusColor(session.status)}>{t(`accounting.status_${session.status}`)}</Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(session.session_date), 'dd/MM/yyyy')}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">{session.worker?.full_name}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {t('accounting.period')}: {session.period_start} → {session.period_end}
              </p>
              {session.notes && (
                <p className="text-sm bg-background rounded p-2">{session.notes}</p>
              )}
            </div>

            {/* Items */}
            {isLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : items && items.length > 0 ? (
              <div className="space-y-2">
                {items.map(item => {
                  const diff = Number(item.difference);
                  return (
                    <div key={item.id} className="border rounded-lg p-3">
                      <p className="font-medium text-sm mb-2">{labelMap[item.item_type] || item.item_type}</p>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div>
                          <p className="text-muted-foreground">{t('accounting.expected')}</p>
                          <p className="font-bold">{Number(item.expected_amount).toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t('accounting.actual')}</p>
                          <p className="font-bold">{Number(item.actual_amount).toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t('accounting.difference')}</p>
                          <p className={`font-bold ${diff >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                            {diff >= 0 ? '+' : ''}{diff.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      {item.notes && (
                        <p className="text-xs text-muted-foreground mt-2">{item.notes}</p>
                      )}
                    </div>
                  );
                })}

                {/* Total */}
                <div className={`border-2 rounded-lg p-3 text-center ${totalDiff >= 0 ? 'border-green-300 bg-green-50' : 'border-destructive/30 bg-destructive/5'}`}>
                  <p className="text-sm text-muted-foreground">{t('accounting.total_difference')}</p>
                  <p className={`text-2xl font-bold ${totalDiff >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                    {totalDiff >= 0 ? '+' : ''}{totalDiff.toLocaleString()} DA
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">لا توجد بنود</p>
            )}
            {/* Sales Details */}
            <div className="border rounded-lg p-3">
              <SalesDetailsSummary
                workerId={session.worker_id}
                periodStart={session.period_start}
                periodEnd={session.period_end}
              />
            </div>

            {/* Product Stock Tracking */}
            <div className="border rounded-lg p-3">
              <ProductStockSummary
                workerId={session.worker_id}
                branchId={session.branch_id || undefined}
                periodStart={session.period_start}
                periodEnd={session.period_end}
              />
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default SessionDetailsDialog;
