import React, { useMemo } from 'react';
import { OrderWithDetails, Worker, Branch } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShoppingCart, Users, Calendar, Building2, Clock, Truck, CheckCircle, XCircle, UserCheck } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { Badge } from '@/components/ui/badge';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', icon: Clock },
  assigned: { label: 'تم التعيين', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', icon: UserCheck },
  in_progress: { label: 'قيد التوصيل', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400', icon: Truck },
  delivered: { label: 'تم التوصيل', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', icon: XCircle },
};

const CHART_COLORS = ['hsl(var(--primary))', 'hsl(142, 76%, 36%)', 'hsl(47, 96%, 53%)', 'hsl(280, 87%, 65%)', 'hsl(var(--destructive))'];

interface OrderStatsProps {
  orders: OrderWithDetails[];
  workers: Worker[];
  branches: Branch[];
  selectedMonth: string;
  setSelectedMonth: (value: string) => void;
  selectedBranch: string;
  setSelectedBranch: (value: string) => void;
}

const OrderStats: React.FC<OrderStatsProps> = ({
  orders,
  workers,
  branches,
  selectedMonth,
  setSelectedMonth,
  selectedBranch,
  setSelectedBranch,
}) => {
  // Filter workers by selected branch
  const filteredWorkers = useMemo(() => {
    if (selectedBranch === 'all') return workers;
    return workers.filter(w => w.branch_id === selectedBranch);
  }, [workers, selectedBranch]);

  // Calculate order stats
  const totalOrders = orders.length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'assigned' || o.status === 'in_progress').length;
  const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;

  // Status distribution
  const statusStats = useMemo(() => {
    const stats: Record<string, number> = {};
    orders.forEach(order => {
      stats[order.status] = (stats[order.status] || 0) + 1;
    });
    return Object.entries(stats).map(([status, count]) => ({
      name: STATUS_CONFIG[status]?.label || status,
      value: count,
      status,
    }));
  }, [orders]);

  // Sales rep stats (created_by)
  const salesRepStats = useMemo(() => {
    const stats: Record<string, { worker: any; orders: number; delivered: number; cancelled: number }> = {};
    
    orders.forEach(order => {
      const workerId = order.created_by;
      const worker = order.created_by_worker;
      
      if (!stats[workerId]) {
        stats[workerId] = {
          worker,
          orders: 0,
          delivered: 0,
          cancelled: 0,
        };
      }
      
      stats[workerId].orders += 1;
      if (order.status === 'delivered') stats[workerId].delivered += 1;
      if (order.status === 'cancelled') stats[workerId].cancelled += 1;
    });
    
    return Object.values(stats).sort((a, b) => b.orders - a.orders);
  }, [orders]);

  // Delivery worker stats (assigned_worker_id)
  const deliveryWorkerStats = useMemo(() => {
    const stats: Record<string, { worker: any; assigned: number; delivered: number; inProgress: number }> = {};
    
    orders.filter(o => o.assigned_worker_id).forEach(order => {
      const workerId = order.assigned_worker_id!;
      const worker = order.assigned_worker;
      
      if (!stats[workerId]) {
        stats[workerId] = {
          worker,
          assigned: 0,
          delivered: 0,
          inProgress: 0,
        };
      }
      
      stats[workerId].assigned += 1;
      if (order.status === 'delivered') stats[workerId].delivered += 1;
      if (order.status === 'in_progress') stats[workerId].inProgress += 1;
    });
    
    return Object.values(stats).sort((a, b) => b.assigned - a.assigned);
  }, [orders]);

  // Chart data for sales reps
  const salesRepChartData = useMemo(() => {
    return salesRepStats.slice(0, 6).map(stat => ({
      name: stat.worker?.full_name?.split(' ')[0] || 'غير معروف',
      'تم التوصيل': stat.delivered,
      'قيد التنفيذ': stat.orders - stat.delivered - stat.cancelled,
      'ملغي': stat.cancelled,
    }));
  }, [salesRepStats]);

  // Chart data for delivery workers
  const deliveryChartData = useMemo(() => {
    return deliveryWorkerStats.slice(0, 6).map(stat => ({
      name: stat.worker?.full_name?.split(' ')[0] || 'غير معروف',
      'تم التوصيل': stat.delivered,
      'قيد التوصيل': stat.inProgress,
      'معين': stat.assigned - stat.delivered - stat.inProgress,
    }));
  }, [deliveryWorkerStats]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="space-y-2">
        {/* Branch Filter */}
        <Select value={selectedBranch} onValueChange={setSelectedBranch}>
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

        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-full">
            <Calendar className="w-4 h-4 ml-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover z-50">
            <SelectItem value="current">الشهر الحالي</SelectItem>
            <SelectItem value="last">الشهر الماضي</SelectItem>
            <SelectItem value="all">الكل</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="p-3 text-center">
            <ShoppingCart className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{totalOrders}</p>
            <p className="text-xs opacity-80">إجمالي الطلبات</p>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(142,76%,36%)] text-primary-foreground">
          <CardContent className="p-3 text-center">
            <CheckCircle className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{deliveredOrders}</p>
            <p className="text-xs opacity-80">تم التوصيل</p>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(47,96%,53%)] text-primary-foreground">
          <CardContent className="p-3 text-center">
            <Clock className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{pendingOrders}</p>
            <p className="text-xs opacity-80">قيد التنفيذ</p>
          </CardContent>
        </Card>
        <Card className="bg-destructive text-destructive-foreground">
          <CardContent className="p-3 text-center">
            <XCircle className="w-6 h-6 mx-auto mb-1" />
            <p className="text-2xl font-bold">{cancelledOrders}</p>
            <p className="text-xs opacity-80">ملغي</p>
          </CardContent>
        </Card>
      </div>

      {/* Status Distribution Pie Chart */}
      {statusStats.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">📊 توزيع حالات الطلبات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusStats}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusStats.map((entry, index) => (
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
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sales Rep Performance Chart */}
      {salesRepChartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">📈 أداء مندوبي المبيعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesRepChartData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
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
                  <Bar dataKey="تم التوصيل" stackId="a" fill="hsl(142, 76%, 36%)" />
                  <Bar dataKey="قيد التنفيذ" stackId="a" fill="hsl(47, 96%, 53%)" />
                  <Bar dataKey="ملغي" stackId="a" fill="hsl(var(--destructive))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delivery Worker Performance Chart */}
      {deliveryChartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">🚚 أداء مندوبي التوصيل</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deliveryChartData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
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
                  <Bar dataKey="تم التوصيل" stackId="a" fill="hsl(142, 76%, 36%)" />
                  <Bar dataKey="قيد التوصيل" stackId="a" fill="hsl(280, 87%, 65%)" />
                  <Bar dataKey="معين" stackId="a" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sales Rep Stats List */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">👤 مندوبي المبيعات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {salesRepStats.map(({ worker, orders, delivered, cancelled }) => (
            <div key={worker?.id || 'unknown'} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  {worker?.full_name?.charAt(0) || '?'}
                </div>
                <div>
                  <p className="font-bold">{worker?.full_name || 'غير معروف'}</p>
                  <p className="text-xs text-muted-foreground">{orders} طلبية</p>
                </div>
              </div>
              <div className="text-left flex gap-2">
                <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                  {delivered} ✓
                </Badge>
                {cancelled > 0 && (
                  <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                    {cancelled} ✗
                  </Badge>
                )}
              </div>
            </div>
          ))}

          {salesRepStats.length === 0 && (
            <p className="text-center py-4 text-muted-foreground">لا توجد بيانات</p>
          )}
        </CardContent>
      </Card>

      {/* Delivery Worker Stats List */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">🚚 مندوبي التوصيل</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {deliveryWorkerStats.map(({ worker, assigned, delivered, inProgress }) => (
            <div key={worker?.id || 'unknown'} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-bold">
                  {worker?.full_name?.charAt(0) || '?'}
                </div>
                <div>
                  <p className="font-bold">{worker?.full_name || 'غير معروف'}</p>
                  <p className="text-xs text-muted-foreground">{assigned} مهمة</p>
                </div>
              </div>
              <div className="text-left flex gap-2">
                <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                  {delivered} ✓
                </Badge>
                {inProgress > 0 && (
                  <Badge variant="outline" className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                    {inProgress} 🚚
                  </Badge>
                )}
              </div>
            </div>
          ))}

          {deliveryWorkerStats.length === 0 && (
            <p className="text-center py-4 text-muted-foreground">لا توجد بيانات</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default OrderStats;
