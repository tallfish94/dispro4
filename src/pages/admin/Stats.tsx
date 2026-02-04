import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PromoWithDetails, Worker, Branch, OrderWithDetails } from '@/types/database';
import { Loader2 } from 'lucide-react';
import { startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PromoStats from '@/components/stats/PromoStats';
import OrderStats from '@/components/stats/OrderStats';

const Stats: React.FC = () => {
  const { activeBranch, role } = useAuth();
  const [promos, setPromos] = useState<PromoWithDetails[]>([]);
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Promo filters
  const [selectedWorker, setSelectedWorker] = useState<string>('all');
  const [selectedPromoMonth, setSelectedPromoMonth] = useState<string>('current');
  
  // Order filters
  const [selectedOrderMonth, setSelectedOrderMonth] = useState<string>('current');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [promosRes, ordersRes, workersRes] = await Promise.all([
        supabase
          .from('promos')
          .select(`
            *,
            customer:customers(*),
            product:products(*),
            worker:workers(*)
          `)
          .order('promo_date', { ascending: false }),
        supabase
          .from('orders')
          .select(`
            *,
            customer:customers(*),
            created_by_worker:workers!orders_created_by_fkey(id, full_name, username),
            assigned_worker:workers!orders_assigned_worker_id_fkey(id, full_name, username)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('workers_safe')
          .select('*')
          .eq('role', 'worker'),
      ]);

      if (promosRes.error) throw promosRes.error;
      if (ordersRes.error) throw ordersRes.error;
      if (workersRes.error) throw workersRes.error;

      setPromos(promosRes.data || []);
      setOrders((ordersRes.data || []) as OrderWithDetails[]);
      setWorkers(workersRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('فشل تحميل البيانات');
    } finally {
      setIsLoading(false);
    }
  };

  const getDateRange = (selectedMonth: string) => {
    const now = new Date();
    if (selectedMonth === 'current') {
      return { start: startOfMonth(now), end: endOfMonth(now) };
    } else if (selectedMonth === 'last') {
      const lastMonth = subMonths(now, 1);
      return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
    }
    return { start: new Date(0), end: now };
  };

  // Get selected branch ID from context
  const selectedBranchId = activeBranch?.id || null;

  // Filter workers by active branch
  const filteredWorkers = useMemo(() => {
    if (!selectedBranchId) return workers;
    return workers.filter(w => w.branch_id === selectedBranchId);
  }, [workers, selectedBranchId]);

  // Filtered promos - use activeBranch from context
  const filteredPromos = useMemo(() => {
    const { start, end } = getDateRange(selectedPromoMonth);
    
    return promos.filter((promo) => {
      const promoDate = new Date(promo.promo_date);
      const inDateRange = promoDate >= start && promoDate <= end;
      const matchesWorker = selectedWorker === 'all' || promo.worker_id === selectedWorker;
      // Filter by branch using worker's branch_id, or show all if no branch selected
      const matchesBranch = !selectedBranchId || promo.worker?.branch_id === selectedBranchId;
      
      return inDateRange && matchesWorker && matchesBranch;
    });
  }, [promos, selectedWorker, selectedPromoMonth, selectedBranchId]);

  // Filtered orders - use activeBranch from context
  const filteredOrders = useMemo(() => {
    const { start, end } = getDateRange(selectedOrderMonth);
    
    return orders.filter((order) => {
      const orderDate = new Date(order.created_at);
      const inDateRange = orderDate >= start && orderDate <= end;
      // Filter by branch_id, or show all if no branch selected
      // Also include orders with null branch_id when filtering
      const matchesBranch = !selectedBranchId || order.branch_id === selectedBranchId || order.branch_id === null;
      
      return inDateRange && matchesBranch;
    });
  }, [orders, selectedOrderMonth, selectedBranchId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">الإحصائيات</h2>

      <Tabs defaultValue="promos" className="w-full">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="promos">العروض</TabsTrigger>
          <TabsTrigger value="orders">الطلبات</TabsTrigger>
        </TabsList>
        
        <TabsContent value="promos" className="mt-4">
          <PromoStats
            promos={filteredPromos}
            workers={filteredWorkers}
            selectedWorker={selectedWorker}
            setSelectedWorker={setSelectedWorker}
            selectedMonth={selectedPromoMonth}
            setSelectedMonth={setSelectedPromoMonth}
          />
        </TabsContent>
        
        <TabsContent value="orders" className="mt-4">
          <OrderStats
            orders={filteredOrders}
            workers={filteredWorkers}
            selectedMonth={selectedOrderMonth}
            setSelectedMonth={setSelectedOrderMonth}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Stats;
