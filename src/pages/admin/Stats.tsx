import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PromoWithDetails, Worker, Branch } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Package, Users, TrendingUp, Loader2, Calendar, Building2 } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const CHART_COLORS = ['hsl(var(--primary))', 'hsl(142, 76%, 36%)', 'hsl(var(--secondary))', 'hsl(47, 96%, 53%)', 'hsl(280, 87%, 65%)'];

const Stats: React.FC = () => {
  const { activeBranch, role } = useAuth();
  const [promos, setPromos] = useState<PromoWithDetails[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('current');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');

  // Sync selectedBranch with activeBranch from context
  useEffect(() => {
    if (role === 'admin' && activeBranch) {
      setSelectedBranch(activeBranch.id);
    } else if (role === 'admin' && !activeBranch) {
      setSelectedBranch('all');
    }
  }, [activeBranch, role]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [promosRes, workersRes, branchesRes] = await Promise.all([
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
          .from('workers_safe')
          .select('*')
          .eq('role', 'worker'),
        supabase
          .from('branches')
          .select('*')
          .eq('is_active', true)
          .order('name'),
      ]);

      if (promosRes.error) throw promosRes.error;
      if (workersRes.error) throw workersRes.error;
      if (branchesRes.error) throw branchesRes.error;

      setPromos(promosRes.data || []);
      setWorkers(workersRes.data || []);
      setBranches(branchesRes.data || []);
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

  // Filter workers by selected branch
  const filteredWorkers = useMemo(() => {
    if (selectedBranch === 'all') return workers;
    return workers.filter(w => w.branch_id === selectedBranch);
  }, [workers, selectedBranch]);

  const filteredPromos = useMemo(() => {
    const { start, end } = getDateRange();
    
    return promos.filter((promo) => {
      const promoDate = new Date(promo.promo_date);
      const inDateRange = promoDate >= start && promoDate <= end;
      const matchesWorker = selectedWorker === 'all' || promo.worker_id === selectedWorker;
      
      // Branch filter - check worker's branch
      const matchesBranch = selectedBranch === 'all' || promo.worker?.branch_id === selectedBranch;
      
      return inDateRange && matchesWorker && matchesBranch;
    });
  }, [promos, selectedWorker, selectedMonth, selectedBranch]);

  const totalVente = filteredPromos.reduce((sum, p) => sum + p.vente_quantity, 0);
  const totalGratuite = filteredPromos.reduce((sum, p) => sum + p.gratuite_quantity, 0);
  const totalPromos = filteredPromos.length;

  const workerStats = filteredWorkers.map((worker) => {
    const workerPromos = filteredPromos.filter((p) => p.worker_id === worker.id);
    return {
      worker,
      totalVente: workerPromos.reduce((sum, p) => sum + p.vente_quantity, 0),
      totalGratuite: workerPromos.reduce((sum, p) => sum + p.gratuite_quantity, 0),
      totalPromos: workerPromos.length,
    };
  }).sort((a, b) => b.totalVente - a.totalVente);

  const productStats = filteredPromos.reduce((acc, promo) => {
    const productName = promo.product?.name || 'غير معروف';
    if (!acc[productName]) {
      acc[productName] = { vente: 0, gratuite: 0, count: 0 };
    }
    acc[productName].vente += promo.vente_quantity;
    acc[productName].gratuite += promo.gratuite_quantity;
    acc[productName].count += 1;
    return acc;
  }, {} as Record<string, { vente: number; gratuite: number; count: number }>);

  // Prepare chart data for workers
  const workerChartData = useMemo(() => {
    return workerStats
      .filter(ws => ws.totalVente > 0 || ws.totalGratuite > 0)
      .slice(0, 6) // Top 6 workers
      .map(ws => ({
        name: ws.worker.full_name.split(' ')[0], // First name only for chart
        مبيعات: ws.totalVente,
        مجاني: ws.totalGratuite,
      }));
  }, [workerStats]);

  // Prepare chart data for products (pie chart)
  const productChartData = useMemo(() => {
    return Object.entries(productStats).map(([name, stats]) => ({
      name,
      value: stats.vente + stats.gratuite,
      vente: stats.vente,
      gratuite: stats.gratuite,
    }));
  }, [productStats]);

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
      <div className="space-y-2">
        {/* Branch Filter */}
        <Select value={selectedBranch} onValueChange={(val) => {
          setSelectedBranch(val);
          setSelectedWorker('all'); // Reset worker when branch changes
        }}>
          <SelectTrigger className="w-full">
            <Building2 className="w-4 h-4 ml-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover z-50">
            <SelectItem value="all">جميع الفروع</SelectItem>
            {branches.map((branch) => (
              <SelectItem key={branch.id} value={branch.id}>
                {branch.name} - {branch.wilaya}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
              {filteredWorkers.map((worker) => (
                <SelectItem key={worker.id} value={worker.id}>
                  {worker.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="p-3 text-center">
            <Package className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{totalVente}</p>
            <p className="text-xs opacity-80">المبيعات</p>
          </CardContent>
        </Card>
        <Card className="bg-green-600 text-white">
          <CardContent className="p-3 text-center">
            <Package className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{totalGratuite}</p>
            <p className="text-xs opacity-80">المجاني</p>
          </CardContent>
        </Card>
        <Card className="bg-secondary text-secondary-foreground">
          <CardContent className="p-3 text-center">
            <TrendingUp className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{totalPromos}</p>
            <p className="text-xs opacity-80">العمليات</p>
          </CardContent>
        </Card>
      </div>

      {/* Worker Performance Chart */}
      {workerChartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">📊 أداء العمال</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workerChartData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    width={60}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--popover))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      direction: 'rtl'
                    }} 
                  />
                  <Legend wrapperStyle={{ direction: 'rtl' }} />
                  <Bar dataKey="مبيعات" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="مجاني" fill="hsl(142, 76%, 36%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Product Distribution Chart */}
      {productChartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">🥧 توزيع المنتجات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={productChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {productChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--popover))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      direction: 'rtl'
                    }}
                    formatter={(value, name, props) => [
                      `${props.payload.vente} مبيعات + ${props.payload.gratuite} مجاني`,
                      props.payload.name
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Worker Stats List */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">قائمة العمال</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {workerStats.map(({ worker, totalVente, totalGratuite, totalPromos }) => (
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
              <div className="text-left flex gap-3">
                <div>
                  <p className="text-lg font-bold text-primary">{totalVente}</p>
                  <p className="text-xs text-muted-foreground">مبيعات</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-green-600">{totalGratuite}</p>
                  <p className="text-xs text-muted-foreground">مجاني</p>
                </div>
              </div>
            </div>
          ))}

          {workerStats.length === 0 && (
            <p className="text-center py-4 text-muted-foreground">لا توجد بيانات</p>
          )}
        </CardContent>
      </Card>

      {/* Product Stats List */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">قائمة المنتجات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {Object.entries(productStats).map(([name, stats]) => (
            <div key={name} className="flex items-center justify-between p-2 border-b last:border-0">
              <span className="font-medium">{name}</span>
              <div className="flex gap-3">
                <span className="text-primary font-bold">{stats.vente} مبيعات</span>
                <span className="text-green-600 font-bold">{stats.gratuite} مجاني</span>
              </div>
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
