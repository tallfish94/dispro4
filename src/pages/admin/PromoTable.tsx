import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PromoWithDetails, Worker } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Users, Calendar, Loader2, FileSpreadsheet, Search, Printer } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';
import PromoPrintView from '@/components/print/PromoPrintView';

const PromoTable: React.FC = () => {
  const [promos, setPromos] = useState<PromoWithDetails[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('current');
  const [searchQuery, setSearchQuery] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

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
          .from('workers_safe')
          .select('*')
          .eq('role', 'worker'),
      ]);

      if (promosRes.error) throw promosRes.error;
      if (workersRes.error) throw workersRes.error;

      setPromos(promosRes.data as PromoWithDetails[] || []);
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

  const filteredPromos = useMemo(() => {
    const { start, end } = getDateRange();
    
    return promos.filter((promo) => {
      const promoDate = new Date(promo.promo_date);
      const inDateRange = promoDate >= start && promoDate <= end;
      const matchesWorker = selectedWorker === 'all' || promo.worker_id === selectedWorker;
      
      // Search filter
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = !query || 
        promo.customer?.name?.toLowerCase().includes(query) ||
        promo.customer?.phone?.toLowerCase().includes(query) ||
        promo.customer?.wilaya?.toLowerCase().includes(query) ||
        promo.customer?.address?.toLowerCase().includes(query) ||
        promo.product?.name?.toLowerCase().includes(query) ||
        promo.worker?.full_name?.toLowerCase().includes(query);
      
      return inDateRange && matchesWorker && matchesSearch;
    });
  }, [promos, selectedWorker, selectedMonth, searchQuery]);

  const getWorkerName = () => {
    if (selectedWorker === 'all') return 'جميع العمال';
    return workers.find(w => w.id === selectedWorker)?.full_name || '';
  };

  const getDateRangeText = () => {
    if (selectedMonth === 'current') return 'الشهر الحالي';
    if (selectedMonth === 'last') return 'الشهر الماضي';
    return 'كل الفترات';
  };

  const handlePrint = () => {
    if (printRef.current) {
      // Show print content
      printRef.current.style.display = 'block';
      
      // Trigger print
      window.print();
      
      // Hide print content after printing
      setTimeout(() => {
        if (printRef.current) {
          printRef.current.style.display = 'none';
        }
      }, 100);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Print View (hidden, shown only during print) */}
      <PromoPrintView
        ref={printRef}
        promos={filteredPromos}
        workerName={getWorkerName()}
        dateRange={getDateRangeText()}
      />

      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-6 h-6 text-primary" />
          <h2 className="text-xl font-bold">جدول البرومو</h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrint}
          disabled={filteredPromos.length === 0}
        >
          <Printer className="w-4 h-4 ml-2" />
          طباعة
        </Button>
      </div>

      {/* Search */}
      <div className="relative no-print">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="البحث عن عميل، منتج، عامل..."
          className="pr-10 text-right"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 no-print">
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

      {/* Summary */}
      <Card className="bg-primary/5 no-print">
        <CardContent className="p-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">إجمالي العمليات:</span>
            <span className="font-bold">{filteredPromos.length}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">إجمالي المبيعات:</span>
            <span className="font-bold text-primary">{filteredPromos.reduce((sum, p) => sum + p.vente_quantity, 0)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">إجمالي المجاني:</span>
            <span className="font-bold text-primary">{filteredPromos.reduce((sum, p) => sum + p.gratuite_quantity, 0)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="no-print">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">سجل البرومو</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-right font-bold">#</TableHead>
                  <TableHead className="text-right font-bold">الاسم</TableHead>
                  <TableHead className="text-right font-bold">العنوان</TableHead>
                  <TableHead className="text-right font-bold">الولاية</TableHead>
                  <TableHead className="text-right font-bold">الهاتف</TableHead>
                  <TableHead className="text-right font-bold">المنتج</TableHead>
                  <TableHead className="text-center font-bold">مبيعات</TableHead>
                  <TableHead className="text-center font-bold">مجاني</TableHead>
                  <TableHead className="text-right font-bold">العامل</TableHead>
                  <TableHead className="text-right font-bold">التاريخ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPromos.map((promo, index) => (
                  <TableRow key={promo.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">{promo.customer?.name || '-'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{promo.customer?.address || '-'}</TableCell>
                    <TableCell className="text-sm">{promo.customer?.wilaya || '-'}</TableCell>
                    <TableCell className="text-sm" dir="ltr">{promo.customer?.phone || '-'}</TableCell>
                    <TableCell className="font-medium">{promo.product?.name || '-'}</TableCell>
                    <TableCell className="text-center">
                      <span className="bg-primary/10 text-primary px-2 py-1 rounded font-bold">
                        {promo.vente_quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="bg-accent/50 text-accent-foreground px-2 py-1 rounded font-bold">
                        {promo.gratuite_quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{promo.worker?.full_name || '-'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(promo.promo_date), 'dd/MM/yyyy', { locale: ar })}
                    </TableCell>
                  </TableRow>
                ))}

                {filteredPromos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      لا توجد بيانات
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PromoTable;