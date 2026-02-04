import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Worker } from '@/types/database';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Truck, Loader2 } from 'lucide-react';

interface DeliveryWorkerSelectProps {
  customerBranchId: string | null;
  value: string;
  onChange: (value: string) => void;
}

const DeliveryWorkerSelect: React.FC<DeliveryWorkerSelectProps> = ({
  customerBranchId,
  value,
  onChange,
}) => {
  const [deliveryWorkers, setDeliveryWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (customerBranchId) {
      fetchDeliveryWorkers();
    } else {
      setDeliveryWorkers([]);
    }
  }, [customerBranchId]);

  const fetchDeliveryWorkers = async () => {
    if (!customerBranchId) return;
    
    setIsLoading(true);
    try {
      // Get workers with delivery role from the same branch
      const { data: workerRoles } = await supabase
        .from('worker_roles')
        .select(`
          worker_id,
          custom_role_id,
          custom_roles!inner(code)
        `)
        .eq('branch_id', customerBranchId)
        .eq('custom_roles.code', 'delivery_rep');

      if (!workerRoles || workerRoles.length === 0) {
        setDeliveryWorkers([]);
        return;
      }

      const workerIds = workerRoles.map(wr => wr.worker_id);

      const { data: workers } = await supabase
        .from('workers')
        .select('*')
        .in('id', workerIds)
        .eq('is_active', true)
        .order('full_name');

      setDeliveryWorkers(workers || []);
    } catch (error) {
      console.error('Error fetching delivery workers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!customerBranchId) {
    return null;
  }

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        <Truck className="w-4 h-4" />
        عامل التوصيل (اختياري)
      </Label>
      {isLoading ? (
        <div className="flex items-center justify-center py-2">
          <Loader2 className="w-4 h-4 animate-spin" />
        </div>
      ) : (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger>
            <SelectValue placeholder="اختر عامل التوصيل" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">بدون تعيين</SelectItem>
            {deliveryWorkers.map((worker) => (
              <SelectItem key={worker.id} value={worker.id}>
                {worker.full_name}
              </SelectItem>
            ))}
            {deliveryWorkers.length === 0 && (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                لا يوجد عمال توصيل في هذا الفرع
              </div>
            )}
          </SelectContent>
        </Select>
      )}
    </div>
  );
};

export default DeliveryWorkerSelect;
