import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PromoWithDetails, Worker } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Package, Users, TrendingUp, Loader2, Calendar } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';

const Stats: React.FC = () => {
  const [promos, setPromos] = useState<PromoWithDetails[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('current');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [promosRes, workersRes] = await Promise.all([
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
          .from('workers')
          .select('*')
          .eq('role', 'worker'),
      ]);

      if (promosRes.error) throw promosRes.error;
      if (workersRes.error) throw workersRes.error;

      setPromos(promosRes.data || []);
      setWorkers(workersRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('فشل تحميل البيانات');
    } finally {
      setIsLoading(false);
    }
  };

  const getDateRange = () => {
    const now = new Date();
    if (selectedMonth === 'current') {
      return { start: startOfMonth(now), end: endOfMonth(now) };
    } else if (selectedMonth === 'last') {
      const lastMonth = subMonths(now, 1);
      return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
    }
    return { start: new Date(0), end: now };
  };

  const filteredPromos = promos.filter((promo) => {
    const { start, end } = getDateRange();
    const promoDate = new Date(promo.promo_date);
    const inDateRange = promoDate >= start && promoDate <= end;
    const matchesWorker = selectedWorker === 'all' || promo.worker_id === selectedWorker;
    return inDateRange && matchesWorker;
  });

  const totalQuantity = filteredPromos.reduce((sum, p) => sum + p.quantity, 0);
  const totalPromos = filteredPromos.length;

  const workerStats = workers.map((worker) => {
    const workerPromos = filteredPromos.filter((p) => p.worker_id === worker.id);
    return {
      worker,
      totalQuantity: workerPromos.reduce((sum, p) => sum + p.quantity, 0),
      totalPromos: workerPromos.length,
    };
  }).sort((a, b) => b.totalQuantity - a.totalQuantity);

  const productStats = filteredPromos.reduce((acc, promo) => {
    const productName = promo.product?.name || 'غير معروف';
    if (!acc[productName]) {
      acc[productName] = { quantity: 0, count: 0 };
    }
    acc[productName].quantity += promo.quantity;
    acc[productName].count += 1;
    return acc;
  }, {} as Record<string, { quantity: number; count: number }>);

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

      {/* Filters */}
      <div className="flex gap-2">
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="flex-1">
            <Calendar className="w-4 h-4 ml-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover z-50">
            <SelectItem value="current">الشهر الحالي</SelectItem>
            <SelectItem value="last">الشهر الماضي</SelectItem>
            <SelectItem value="all">الكل</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedWorker} onValueChange={setSelectedWorker}>
          <SelectTrigger className="flex-1">
            <Users className="w-4 h-4 ml-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover z-50">
            <SelectItem value="all">جميع العمال</SelectItem>
            {workers.map((worker) => (
              <SelectItem key={worker.id} value={worker.id}>
                {worker.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="p-4 text-center">
            <Package className="w-8 h-8 mx-auto mb-2" />
            <p className="text-3xl font-bold">{totalQuantity}</p>
            <p className="text-sm opacity-80">إجمالي العلب</p>
          </CardContent>
        </Card>
        <Card className="bg-secondary text-secondary-foreground">
          <CardContent className="p-4 text-center">
            <TrendingUp className="w-8 h-8 mx-auto mb-2" />
            <p className="text-3xl font-bold">{totalPromos}</p>
            <p className="text-sm opacity-80">عدد العمليات</p>
          </CardContent>
        </Card>
      </div>

      {/* Worker Stats */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">أداء العمال</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {workerStats.map(({ worker, totalQuantity, totalPromos }) => (
            <div key={worker.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  {worker.full_name.charAt(0)}
                </div>
                <div>
                  <p className="font-bold">{worker.full_name}</p>
                  <p className="text-xs text-muted-foreground">{totalPromos} عملية</p>
                </div>
              </div>
              <div className="text-left">
                <p className="text-xl font-bold text-primary">{totalQuantity}</p>
                <p className="text-xs text-muted-foreground">علبة</p>
              </div>
            </div>
          ))}

          {workerStats.length === 0 && (
            <p className="text-center py-4 text-muted-foreground">لا توجد بيانات</p>
          )}
        </CardContent>
      </Card>

      {/* Product Stats */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">المنتجات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {Object.entries(productStats).map(([name, stats]) => (
            <div key={name} className="flex items-center justify-between p-2 border-b last:border-0">
              <span className="font-medium">{name}</span>
              <span className="text-primary font-bold">{stats.quantity} علبة</span>
            </div>
          ))}

          {Object.keys(productStats).length === 0 && (
            <p className="text-center py-4 text-muted-foreground">لا توجد بيانات</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Stats;
