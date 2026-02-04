import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Printer, Users, UserCheck } from 'lucide-react';
import { Worker, OrderWithDetails } from '@/types/database';

interface PrintOrdersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workers: Worker[];
  orders: OrderWithDetails[];
  onPrint: (filterWorkerId: string | null, printPerWorker: boolean) => void;
}

const PrintOrdersDialog: React.FC<PrintOrdersDialogProps> = ({
  open,
  onOpenChange,
  workers,
  orders,
  onPrint,
}) => {
  const [selectedWorkerFilter, setSelectedWorkerFilter] = useState<string>('all');
  const [printPerWorker, setPrintPerWorker] = useState(false);

  // Get unique workers who have assigned orders
  const workersWithOrders = workers.filter(worker => 
    orders.some(order => order.assigned_worker_id === worker.id)
  );

  // Count orders per worker
  const getWorkerOrderCount = (workerId: string) => {
    return orders.filter(o => o.assigned_worker_id === workerId).length;
  };

  // Count unassigned orders
  const unassignedOrdersCount = orders.filter(o => !o.assigned_worker_id).length;

  const handlePrint = () => {
    const filterWorkerId = selectedWorkerFilter === 'all' ? null : 
                          selectedWorkerFilter === 'unassigned' ? 'unassigned' : 
                          selectedWorkerFilter;
    onPrint(filterWorkerId, printPerWorker);
    onOpenChange(false);
  };

  // Get filtered orders count
  const getFilteredOrdersCount = () => {
    if (printPerWorker) {
      return orders.filter(o => o.assigned_worker_id).length;
    }
    if (selectedWorkerFilter === 'all') return orders.length;
    if (selectedWorkerFilter === 'unassigned') return unassignedOrdersCount;
    return getWorkerOrderCount(selectedWorkerFilter);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="w-5 h-5" />
            خيارات الطباعة
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Filter by Worker */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              تصفية حسب عامل التوصيل
            </Label>
            <Select 
              value={selectedWorkerFilter} 
              onValueChange={setSelectedWorkerFilter}
              disabled={printPerWorker}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر العامل" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    جميع الطلبات ({orders.length})
                  </span>
                </SelectItem>
                <SelectItem value="unassigned">
                  <span className="flex items-center gap-2 text-orange-600">
                    بدون عامل ({unassignedOrdersCount})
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
              <div className="font-medium">طباعة قائمة منفصلة لكل عامل</div>
              <p className="text-sm text-muted-foreground mt-1">
                سيتم طباعة صفحة منفصلة لكل عامل توصيل تحتوي على طلباته فقط
              </p>
            </Label>
          </div>

          {/* Workers with orders summary */}
          {printPerWorker && workersWithOrders.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg">
              <p className="text-sm font-medium mb-2">سيتم طباعة {workersWithOrders.length} صفحات:</p>
              <ScrollArea className="max-h-32">
                <ul className="text-sm space-y-1">
                  {workersWithOrders.map((worker) => (
                    <li key={worker.id} className="flex items-center justify-between">
                      <span>{worker.full_name}</span>
                      <span className="text-muted-foreground">{getWorkerOrderCount(worker.id)} طلبات</span>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>
          )}

          {/* Summary */}
          <div className="bg-primary/10 p-4 rounded-lg text-center">
            <p className="text-lg font-bold">{getFilteredOrdersCount()}</p>
            <p className="text-sm text-muted-foreground">طلبات سيتم طباعتها</p>
          </div>

          {/* Print Button */}
          <Button 
            onClick={handlePrint} 
            className="w-full"
            disabled={getFilteredOrdersCount() === 0}
          >
            <Printer className="w-4 h-4 ml-2" />
            طباعة
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PrintOrdersDialog;
