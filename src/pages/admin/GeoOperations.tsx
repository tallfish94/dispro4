import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Loader2, Navigation, Clock, User, ShoppingCart, Truck, UserPlus, CreditCard, Filter } from 'lucide-react';
import { useVisitTrackingList, getOperationLabel, OperationType } from '@/hooks/useVisitTracking';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const OPERATION_ICONS: Record<string, React.ElementType> = {
  order: ShoppingCart,
  direct_sale: Truck,
  delivery: Navigation,
  add_customer: UserPlus,
  debt_collection: CreditCard,
};

const OPERATION_COLORS: Record<string, string> = {
  order: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  direct_sale: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  delivery: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  add_customer: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  debt_collection: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const GeoOperations: React.FC = () => {
  const { activeBranch } = useAuth();
  const today = new Date().toISOString().split('T')[0];
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [selectedWorker, setSelectedWorker] = useState('all');
  const [selectedType, setSelectedType] = useState('all');

  const { data: visits, isLoading } = useVisitTrackingList({
    dateFrom,
    dateTo,
    workerId: selectedWorker,
    operationType: selectedType,
  });

  // Fetch workers for filter
  const { data: workers } = useQuery({
    queryKey: ['workers-list-geo', activeBranch?.id],
    queryFn: async () => {
      let query = supabase.from('workers_safe').select('id, full_name').eq('is_active', true);
      if (activeBranch?.id) {
        query = query.eq('branch_id', activeBranch.id);
      }
      const { data } = await query.order('full_name');
      return data || [];
    },
  });

  // Stats
  const stats = useMemo(() => {
    if (!visits) return { total: 0, orders: 0, sales: 0, deliveries: 0, customers: 0 };
    return {
      total: visits.length,
      orders: visits.filter(v => v.operation_type === 'order').length,
      sales: visits.filter(v => v.operation_type === 'direct_sale').length,
      deliveries: visits.filter(v => v.operation_type === 'delivery').length,
      customers: visits.filter(v => v.operation_type === 'add_customer').length,
    };
  }, [visits]);

  return (
    <div className="p-4 space-y-4" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-2">
        <MapPin className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-bold">العمليات الجغرافية</h2>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Card className="bg-blue-50 dark:bg-blue-950/20">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-blue-600">{stats.orders}</p>
            <p className="text-xs text-muted-foreground">طلبيات</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 dark:bg-green-950/20">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-green-600">{stats.sales}</p>
            <p className="text-xs text-muted-foreground">بيع مباشر</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 dark:bg-purple-950/20">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-purple-600">{stats.deliveries}</p>
            <p className="text-xs text-muted-foreground">توصيلات</p>
          </CardContent>
        </Card>
        <Card className="bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-orange-600">{stats.customers}</p>
            <p className="text-xs text-muted-foreground">عملاء جدد</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3 space-y-3">
          <div className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
            <Filter className="w-4 h-4" />
            تصفية
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">من تاريخ</Label>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="text-sm" />
            </div>
            <div>
              <Label className="text-xs">إلى تاريخ</Label>
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select value={selectedWorker} onValueChange={setSelectedWorker}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="العامل" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">كل العمال</SelectItem>
                {workers?.map(w => (
                  <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="نوع العملية" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">كل العمليات</SelectItem>
                <SelectItem value="order">طلبية</SelectItem>
                <SelectItem value="direct_sale">بيع مباشر</SelectItem>
                <SelectItem value="delivery">توصيل</SelectItem>
                <SelectItem value="add_customer">إضافة عميل</SelectItem>
                <SelectItem value="debt_collection">تحصيل دين</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : !visits || visits.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <MapPin className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>لا توجد عمليات مسجلة في هذه الفترة</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{visits.length} عملية</p>
          {visits.map(visit => {
            const Icon = OPERATION_ICONS[visit.operation_type] || MapPin;
            const colorClass = OPERATION_COLORS[visit.operation_type] || 'bg-muted text-muted-foreground';
            return (
              <Card key={visit.id}>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colorClass}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            {getOperationLabel(visit.operation_type as OperationType)}
                          </Badge>
                          {visit.customer_name && (
                            <span className="text-sm font-medium">{visit.customer_name}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <User className="w-3 h-3" />
                          <span>{visit.worker_name}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          <span>{format(new Date(visit.created_at), 'dd/MM HH:mm', { locale: ar })}</span>
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0"
                      onClick={() => {
                        window.open(`https://www.google.com/maps?q=${visit.latitude},${visit.longitude}`, '_blank');
                      }}
                    >
                      <Navigation className="w-4 h-4 text-primary" />
                    </Button>
                  </div>
                  {visit.address && (
                    <p className="text-xs text-muted-foreground mt-2 mr-12">{visit.address}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GeoOperations;
