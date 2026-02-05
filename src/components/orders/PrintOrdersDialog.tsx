import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Printer, Users, UserCheck, Calendar, Download } from 'lucide-react';
import { Worker, OrderWithDetails, Product } from '@/types/database';
import { format } from 'date-fns';
import { ar, fr, enUS } from 'date-fns/locale';
import { useLanguage } from '@/contexts/LanguageContext';

interface PrintOrdersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workers: Worker[];
  orders: OrderWithDetails[];
  products: Product[];
  onPrint: (filterWorkerId: string | null, printPerWorker: boolean, filteredOrders: OrderWithDetails[]) => void;
  onExportCSV: (filteredOrders: OrderWithDetails[]) => void;
}

const PrintOrdersDialog: React.FC<PrintOrdersDialogProps> = ({
  open,
  onOpenChange,
  workers,
  orders,
  products,
  onPrint,
  onExportCSV,
}) => {
  const { t, language, dir } = useLanguage();
  const [selectedWorkerFilter, setSelectedWorkerFilter] = useState<string>('all');
  const [printPerWorker, setPrintPerWorker] = useState(false);
  const [deliveryDateFrom, setDeliveryDateFrom] = useState<string>('');
  const [deliveryDateTo, setDeliveryDateTo] = useState<string>('');

  const getDateLocale = () => {
    switch (language) {
      case 'fr': return fr;
      case 'en': return enUS;
      default: return ar;
    }
  };

  // Filter orders based on all criteria
  const filteredOrders = useMemo(() => {
    let result = [...orders];

    // Filter by delivery date range
    if (deliveryDateFrom) {
      result = result.filter(o => o.delivery_date && o.delivery_date >= deliveryDateFrom);
    }
    if (deliveryDateTo) {
      result = result.filter(o => o.delivery_date && o.delivery_date <= deliveryDateTo);
    }

    // Filter by worker (only if not printing per worker)
    if (!printPerWorker && selectedWorkerFilter !== 'all') {
      if (selectedWorkerFilter === 'unassigned') {
        result = result.filter(o => !o.assigned_worker_id);
      } else {
        result = result.filter(o => o.assigned_worker_id === selectedWorkerFilter);
      }
    }

    return result;
  }, [orders, deliveryDateFrom, deliveryDateTo, selectedWorkerFilter, printPerWorker]);

  // Get unique workers who have assigned orders (from filtered orders)
  const workersWithOrders = useMemo(() => {
    return workers.filter(worker => 
      filteredOrders.some(order => order.assigned_worker_id === worker.id)
    );
  }, [workers, filteredOrders]);

  // Count orders per worker (from filtered orders)
  const getWorkerOrderCount = (workerId: string) => {
    return filteredOrders.filter(o => o.assigned_worker_id === workerId).length;
  };

  // Count unassigned orders (from filtered orders)
  const unassignedOrdersCount = useMemo(() => {
    return filteredOrders.filter(o => !o.assigned_worker_id).length;
  }, [filteredOrders]);

  const handlePrint = () => {
    const filterWorkerId = selectedWorkerFilter === 'all' ? null : 
                          selectedWorkerFilter === 'unassigned' ? 'unassigned' : 
                          selectedWorkerFilter;
    onPrint(filterWorkerId, printPerWorker, filteredOrders);
    onOpenChange(false);
  };

  const handleExportCSV = () => {
    onExportCSV(filteredOrders);
  };

  // Get filtered orders count for display
  const getDisplayOrdersCount = () => {
    if (printPerWorker) {
      return filteredOrders.filter(o => o.assigned_worker_id).length;
    }
    return filteredOrders.length;
  };

  // Get date range display text
  const getDateRangeText = () => {
    if (!deliveryDateFrom && !deliveryDateTo) return null;
    if (deliveryDateFrom && deliveryDateTo) {
      return `${format(new Date(deliveryDateFrom), 'dd MMM', { locale: getDateLocale() })} - ${format(new Date(deliveryDateTo), 'dd MMM', { locale: getDateLocale() })}`;
    }
    if (deliveryDateFrom) {
      return `${t('print.from')} ${format(new Date(deliveryDateFrom), 'dd MMM yyyy', { locale: getDateLocale() })}`;
    }
    return `${t('print.to')} ${format(new Date(deliveryDateTo), 'dd MMM yyyy', { locale: getDateLocale() })}`;
  };

  // Reset date filters
  const resetDateFilters = () => {
    setDeliveryDateFrom('');
    setDeliveryDateTo('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir={dir}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="w-5 h-5" />
            {t('print.title')}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-5 py-4 px-1">
            {/* Filter by Delivery Date */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {t('print.filter_by_date')}
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">{t('print.from')}</Label>
                  <Input
                    type="date"
                    value={deliveryDateFrom}
                    onChange={(e) => setDeliveryDateFrom(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">{t('print.to')}</Label>
                  <Input
                    type="date"
                    value={deliveryDateTo}
                    onChange={(e) => setDeliveryDateTo(e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>
              {(deliveryDateFrom || deliveryDateTo) && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{getDateRangeText()}</span>
                  <Button variant="ghost" size="sm" onClick={resetDateFilters}>
                    {t('print.clear_filter')}
                  </Button>
                </div>
              )}
            </div>

            {/* Filter by Worker */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                {t('print.filter_by_worker')}
              </Label>
              <Select 
                value={selectedWorkerFilter} 
                onValueChange={setSelectedWorkerFilter}
                disabled={printPerWorker}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('print.select_worker')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      {t('print.all_orders')} ({filteredOrders.length})
                    </span>
                  </SelectItem>
                  <SelectItem value="unassigned">
                    <span className="flex items-center gap-2 text-orange-600">
                      {t('print.without_worker')} ({unassignedOrdersCount})
                    </span>
                  </SelectItem>
                  {workersWithOrders.map((worker) => (
                    <SelectItem key={worker.id} value={worker.id}>
                      <span className="flex items-center gap-2">
                        {worker.full_name} ({getWorkerOrderCount(worker.id)})
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Print Per Worker Option */}
            <div className="flex items-center space-x-2 space-x-reverse bg-muted/50 p-4 rounded-lg">
              <Checkbox
                id="printPerWorker"
                checked={printPerWorker}
                onCheckedChange={(checked) => {
                  setPrintPerWorker(checked as boolean);
                  if (checked) {
                    setSelectedWorkerFilter('all');
                  }
                }}
              />
              <Label htmlFor="printPerWorker" className="flex-1 cursor-pointer">
                <div className="font-medium">{t('print.per_worker')}</div>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('print.per_worker_desc')}
                </p>
              </Label>
            </div>

            {/* Workers with orders summary */}
            {printPerWorker && workersWithOrders.length > 0 && (
              <div className="bg-accent/50 p-4 rounded-lg">
                <p className="text-sm font-medium mb-2">
                  {t('print.pages_count').replace('{count}', String(workersWithOrders.length))}:
                </p>
                <ScrollArea className="max-h-32">
                  <ul className="text-sm space-y-1">
                    {workersWithOrders.map((worker) => (
                      <li key={worker.id} className="flex items-center justify-between">
                        <span>{worker.full_name}</span>
                        <span className="text-muted-foreground">{getWorkerOrderCount(worker.id)} {t('print.orders_count')}</span>
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              </div>
            )}

            {/* Summary */}
            <div className="bg-primary/10 p-4 rounded-lg text-center">
              <p className="text-lg font-bold">{getDisplayOrdersCount()}</p>
              <p className="text-sm text-muted-foreground">{t('print.orders_to_print')}</p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button 
                onClick={handlePrint} 
                disabled={getDisplayOrdersCount() === 0}
              >
                <Printer className="w-4 h-4 ms-2" />
                {t('common.print')}
              </Button>
              <Button 
                variant="outline"
                onClick={handleExportCSV}
                disabled={filteredOrders.length === 0}
              >
                <Download className="w-4 h-4 ms-2" />
                {t('common.export_csv')}
              </Button>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default PrintOrdersDialog;