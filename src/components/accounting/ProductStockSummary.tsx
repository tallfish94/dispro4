import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Loader2, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ProductStockSummaryProps {
  workerId: string;
  branchId?: string;
  periodStart: string;
  periodEnd: string;
}

interface ProductMovementRow {
  product_name: string;
  loaded: number;
  sold: number;
  returned: number;
  remaining: number;
}

const ProductStockSummary: React.FC<ProductStockSummaryProps> = ({
  workerId, branchId, periodStart, periodEnd,
}) => {
  const { t } = useLanguage();

  const { data: rows, isLoading } = useQuery({
    queryKey: ['product-stock-summary', workerId, periodStart, periodEnd],
    queryFn: async (): Promise<ProductMovementRow[]> => {
      // 1. Products loaded to worker in period
      const { data: loadMovements } = await supabase
        .from('stock_movements')
        .select('product_id, quantity, product:products(name)')
        .eq('worker_id', workerId)
        .eq('movement_type', 'load')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      // 2. Products delivered (sold) in period
      const { data: deliveryMovements } = await supabase
        .from('stock_movements')
        .select('product_id, quantity, product:products(name)')
        .eq('worker_id', workerId)
        .eq('movement_type', 'delivery')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      // 3. Returns in period
      const { data: returnMovements } = await supabase
        .from('stock_movements')
        .select('product_id, quantity, product:products(name)')
        .eq('worker_id', workerId)
        .eq('movement_type', 'return')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      // Aggregate by product
      const productMap: Record<string, ProductMovementRow> = {};

      const addToMap = (items: any[] | null, field: 'loaded' | 'sold' | 'returned') => {
        if (!items) return;
        for (const item of items) {
          const pid = item.product_id;
          const name = (item as any).product?.name || pid;
          if (!productMap[pid]) {
            productMap[pid] = { product_name: name, loaded: 0, sold: 0, returned: 0, remaining: 0 };
          }
          productMap[pid][field] += Number(item.quantity || 0);
        }
      };

      addToMap(loadMovements, 'loaded');
      addToMap(deliveryMovements, 'sold');
      addToMap(returnMovements, 'returned');

      // Calculate remaining
      return Object.values(productMap).map(row => ({
        ...row,
        remaining: row.loaded - row.sold - row.returned,
      })).filter(row => row.loaded > 0 || row.sold > 0 || row.returned > 0);
    },
    enabled: !!workerId && !!periodStart && !!periodEnd,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-3 text-sm">
        {t('accounting.no_product_movements')}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <Package className="w-4 h-4 text-primary" />
        <span className="font-semibold text-sm">{t('accounting.product_tracking')}</span>
      </div>

      {/* Header */}
      <div className="grid grid-cols-5 gap-1 text-xs text-muted-foreground text-center font-medium border-b pb-1">
        <span className="text-start">{t('stock.product')}</span>
        <span>{t('accounting.loaded')}</span>
        <span>{t('accounting.sold')}</span>
        <span>{t('accounting.returned')}</span>
        <span>{t('accounting.remaining')}</span>
      </div>

      {/* Rows */}
      {rows.map((row) => (
        <div key={row.product_name} className="grid grid-cols-5 gap-1 text-xs text-center items-center py-1 border-b border-dashed last:border-0">
          <span className="text-start font-medium truncate">{row.product_name}</span>
          <span>{row.loaded}</span>
          <span className="text-green-600 font-bold">{row.sold}</span>
          <span className="text-orange-600">{row.returned}</span>
          <Badge
            variant="secondary"
            className={`text-xs justify-center ${row.remaining < 0 ? 'bg-destructive/10 text-destructive' : ''}`}
          >
            {row.remaining}
          </Badge>
        </div>
      ))}

      {/* Totals */}
      <div className="grid grid-cols-5 gap-1 text-xs text-center font-bold border-t pt-1 bg-muted/30 rounded p-1">
        <span className="text-start">{t('common.total')}</span>
        <span>{rows.reduce((s, r) => s + r.loaded, 0)}</span>
        <span className="text-green-600">{rows.reduce((s, r) => s + r.sold, 0)}</span>
        <span className="text-orange-600">{rows.reduce((s, r) => s + r.returned, 0)}</span>
        <span>{rows.reduce((s, r) => s + r.remaining, 0)}</span>
      </div>
    </div>
  );
};

export default ProductStockSummary;
