import React, { useState } from 'react';
import { AlertTriangle, Package, User, ChevronLeft, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/contexts/LanguageContext';
import { useStockAlerts, StockAlert } from '@/hooks/useStockAlerts';
import { useAuth } from '@/contexts/AuthContext';
import QuickLoadDialog from './QuickLoadDialog';

const StockAlertsNotification: React.FC = () => {
  const { t, dir } = useLanguage();
  const { role } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const { data: alerts = [], isLoading } = useStockAlerts();
  const [quickLoad, setQuickLoad] = useState<{
    workerId: string;
    workerName: string;
    items: { product_id: string; product_name: string; deficit: number }[];
  } | null>(null);

  const isAdmin = role === 'admin' || role === 'branch_admin';
  if (!isAdmin) return null;

  // Group alerts by worker
  const alertsByWorker = alerts.reduce((acc, alert) => {
    if (!acc[alert.worker_id]) {
      acc[alert.worker_id] = { worker_name: alert.worker_name, items: [] };
    }
    acc[alert.worker_id].items.push(alert);
    return acc;
  }, {} as Record<string, { worker_name: string; items: StockAlert[] }>);

  const workerCount = Object.keys(alertsByWorker).length;

  const handleWorkerClick = (workerId: string, workerName: string, items: StockAlert[]) => {
    setIsOpen(false);
    setQuickLoad({
      workerId,
      workerName,
      items: items.map(i => ({
        product_id: i.product_id,
        product_name: i.product_name,
        deficit: i.deficit,
      })),
    });
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative w-8 h-8 bg-red-500/10 hover:bg-red-500/20">
            <AlertTriangle className={`w-4 h-4 ${alerts.length > 0 ? 'text-red-500' : 'text-red-400'}`} />
            {alerts.length > 0 && (
              <Badge
                className="absolute -top-1 -end-1 h-5 min-w-5 flex items-center justify-center p-0 text-xs bg-destructive text-destructive-foreground border-0"
              >
                {alerts.length}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-96 p-0" align="end" dir={dir}>
          <div className="p-3 border-b bg-destructive text-destructive-foreground rounded-t-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-semibold">{t('stock.alerts_title')}</span>
              <Badge variant="secondary" className="ms-auto bg-white/20 text-white border-0">
                {alerts.length}
              </Badge>
            </div>
            {workerCount > 0 && (
              <p className="text-xs mt-1 opacity-80">
                {workerCount} {t('stock.workers_with_deficit')}
              </p>
            )}
          </div>

          <ScrollArea className="max-h-96">
            {isLoading ? (
              <div className="p-4 text-center text-muted-foreground">
                {t('common.loading')}
              </div>
            ) : alerts.length === 0 ? (
              <div className="p-6 text-center">
                <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                <p className="text-sm font-medium text-muted-foreground">{t('stock.no_alerts')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('stock.all_balanced')}</p>
              </div>
            ) : (
              <div className="divide-y">
                {Object.entries(alertsByWorker).map(([workerId, { worker_name, items }]) => (
                  <div
                    key={workerId}
                    className="p-3 space-y-2 cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleWorkerClick(workerId, worker_name, items)}
                  >
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-primary" />
                      <span className="font-semibold text-sm">{worker_name}</span>
                      <Badge variant="destructive" className="ms-auto text-xs">
                        {items.length} {t('stock.deficit_items')}
                      </Badge>
                      <Truck className="w-4 h-4 text-primary opacity-60" />
                    </div>
                    <div className="space-y-1">
                      {items.map((alert) => (
                        <div
                          key={`${alert.worker_id}-${alert.product_id}`}
                          className="flex items-center justify-between text-xs bg-destructive/5 rounded-md p-2"
                        >
                          <span className="font-medium">{alert.product_name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">
                              {t('stock.in_truck')}: <strong>{alert.current_stock}</strong>
                            </span>
                            <ChevronLeft className="w-3 h-3 text-muted-foreground" />
                            <span className="text-muted-foreground">
                              {t('stock.needed')}: <strong className="text-destructive">{alert.required_quantity}</strong>
                            </span>
                            <Badge variant="destructive" className="text-xs px-1.5">
                              -{alert.deficit}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </PopoverContent>
      </Popover>

      {quickLoad && (
        <QuickLoadDialog
          open={!!quickLoad}
          onOpenChange={(open) => { if (!open) setQuickLoad(null); }}
          workerId={quickLoad.workerId}
          workerName={quickLoad.workerName}
          deficitItems={quickLoad.items}
        />
      )}
    </>
  );
};

export default StockAlertsNotification;
