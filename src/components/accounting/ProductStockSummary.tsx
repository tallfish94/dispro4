import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Loader2, Package, Truck } from 'lucide-react';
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
  unit_price: number;
  sold_value: number;
  selling_unit: string;
  raw_unit_price: number;
}

interface WorkerStockRow {
  product_name: string;
  quantity: number;
  unit_price: number;
  total_value: number;
  selling_unit: string;
  raw_unit_price: number;
}

// Get raw unit price (the price per pricing unit before box conversion)
const getRawUnitPrice = (p: any): number => {
  return Number(p?.price_gros || p?.price_super_gros || p?.price_retail || p?.price_invoice || 0);
};

// Calculate the box price based on pricing unit
const calcBoxPrice = (p: any): number => {
  const rawPrice = getRawUnitPrice(p);
  if (!rawPrice) return 0;
  const pricingUnit = p?.pricing_unit || 'box';
  if (pricingUnit === 'kg') {
    const weightPerBox = Number(p?.weight_per_box || 0);
    return rawPrice * weightPerBox;
  }
  if (pricingUnit === 'unit') {
    const piecesPerBox = Number(p?.pieces_per_box || 1);
    return rawPrice * piecesPerBox;
  }
  return rawPrice;
};

const ProductStockSummary: React.FC<ProductStockSummaryProps> = ({
  workerId, branchId, periodStart, periodEnd,
}) => {
  const { t, language } = useLanguage();

  // Movement tracking for the period
  const { data: rows, isLoading } = useQuery({
    queryKey: ['product-stock-summary', workerId, periodStart, periodEnd],
    queryFn: async (): Promise<ProductMovementRow[]> => {
      const productSelect = 'product_id, quantity, product:products(name, price_gros, price_super_gros, price_invoice, price_retail, pricing_unit, weight_per_box, pieces_per_box)';
      
      const { data: loadMovements } = await supabase
        .from('stock_movements')
        .select(productSelect)
        .eq('worker_id', workerId)
        .eq('movement_type', 'load')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      const { data: deliveryMovements } = await supabase
        .from('stock_movements')
        .select(productSelect)
        .eq('worker_id', workerId)
        .eq('movement_type', 'delivery')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      const { data: returnMovements } = await supabase
        .from('stock_movements')
        .select(productSelect)
        .eq('worker_id', workerId)
        .eq('movement_type', 'return')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      const productMap: Record<string, ProductMovementRow> = {};

      const addToMap = (items: any[] | null, field: 'loaded' | 'sold' | 'returned') => {
        if (!items) return;
        for (const item of items) {
          const pid = item.product_id;
          const name = (item as any).product?.name || pid;
          const boxPrice = calcBoxPrice(item.product);
          const rawPrice = getRawUnitPrice(item.product);
          const pricingUnit = item.product?.pricing_unit || 'box';
          if (!productMap[pid]) {
            productMap[pid] = { product_name: name, loaded: 0, sold: 0, returned: 0, remaining: 0, unit_price: boxPrice, sold_value: 0, selling_unit: pricingUnit, raw_unit_price: rawPrice };
          }
          if (!productMap[pid].unit_price && boxPrice) {
            productMap[pid].unit_price = boxPrice;
          }
          productMap[pid][field] += Number(item.quantity || 0);
        }
      };

      addToMap(loadMovements, 'loaded');
      addToMap(deliveryMovements, 'sold');
      addToMap(returnMovements, 'returned');

      return Object.values(productMap).map(row => ({
        ...row,
        remaining: row.loaded - row.sold - row.returned,
        sold_value: row.sold * row.unit_price,
      })).filter(row => row.loaded > 0 || row.sold > 0 || row.returned > 0);
    },
    enabled: !!workerId && !!periodStart && !!periodEnd,
  });

  // Current worker stock (truck inventory)
  const { data: truckStock, isLoading: truckLoading } = useQuery({
    queryKey: ['worker-truck-stock', workerId],
    queryFn: async (): Promise<WorkerStockRow[]> => {
      const { data } = await supabase
        .from('worker_stock')
        .select('quantity, product:products(name, price_gros, price_super_gros, price_invoice, price_retail, pricing_unit, weight_per_box, pieces_per_box)')
        .eq('worker_id', workerId)
        .gt('quantity', 0);

      if (!data) return [];

      return data.map((item: any) => {
        const boxPrice = calcBoxPrice(item.product);
        const rawPrice = getRawUnitPrice(item.product);
        const pricingUnit = item.product?.pricing_unit || 'box';
        return {
          product_name: item.product?.name || '',
          quantity: item.quantity,
          unit_price: boxPrice,
          total_value: item.quantity * boxPrice,
          selling_unit: pricingUnit,
          raw_unit_price: rawPrice,
        };
      }).filter((r: WorkerStockRow) => r.quantity > 0);
    },
    enabled: !!workerId,
  });

  const totalTruckValue = truckStock?.reduce((s, r) => s + r.total_value, 0) || 0;
  const totalTruckQty = truckStock?.reduce((s, r) => s + r.quantity, 0) || 0;

  if (isLoading && truckLoading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Current Truck Stock */}
      {truckStock && truckStock.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <Truck className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">{t('accounting.truck_stock')}</span>
          </div>

          <div className="grid grid-cols-5 gap-1 text-xs text-muted-foreground text-center font-medium border-b pb-1">
            <span className="text-start">{t('stock.product')}</span>
            <span>{t('stock.quantity')}</span>
            <span>{t('accounting.unit_price')}</span>
            <span>{t('accounting.box_price')}</span>
            <span>{t('accounting.total_value')}</span>
          </div>

          {truckStock.map((row) => (
            <div key={row.product_name} className="grid grid-cols-5 gap-1 text-xs text-center items-center py-1 border-b border-dashed last:border-0">
              <span className="text-start font-medium text-wrap">{row.product_name}</span>
              <span className="font-bold">{row.quantity}</span>
              <span className="text-muted-foreground">{row.raw_unit_price.toLocaleString()}</span>
              <span>{row.unit_price.toLocaleString()}</span>
              <span className="font-bold">{row.total_value.toLocaleString()}</span>
            </div>
          ))}

          {/* Truck totals */}
          <div className="grid grid-cols-5 gap-1 text-xs text-center font-bold border-t-2 pt-1 bg-primary/5 rounded p-1.5">
            <span className="text-start">{t('common.total')}</span>
            <span>{totalTruckQty}</span>
            <span>-</span>
            <span>-</span>
            <span className="text-primary">{totalTruckValue.toLocaleString()} DA</span>
          </div>
        </div>
      )}

      {truckStock && truckStock.length === 0 && (
        <p className="text-center text-muted-foreground py-2 text-xs">
          {t('accounting.no_truck_stock')}
        </p>
      )}

      {/* Period Movement Tracking */}
      {rows && rows.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">{t('accounting.product_tracking')}</span>
          </div>

          <div className="grid grid-cols-8 gap-1 text-xs text-muted-foreground text-center font-medium border-b pb-1">
            <span className="text-start">{t('stock.product')}</span>
            <span>{t('accounting.unit_price')}</span>
            <span>{t('accounting.loaded')}</span>
            <span>{t('accounting.sold')}</span>
            <span>{t('accounting.returned')}</span>
            <span>{t('accounting.remaining')}</span>
            <span>{t('accounting.box_price')}</span>
            <span>{t('accounting.total_value')}</span>
          </div>

          {rows.map((row) => (
            <div key={row.product_name} className="grid grid-cols-8 gap-1 text-xs text-center items-center py-1 border-b border-dashed last:border-0">
              <span className="text-start font-medium text-wrap">{row.product_name}</span>
              <span className="text-muted-foreground">{row.raw_unit_price.toLocaleString()}</span>
              <span>{row.loaded}</span>
              <span className="font-bold">{row.sold}</span>
              <span>{row.returned}</span>
              <Badge
                variant="secondary"
                className={`text-xs justify-center ${row.remaining < 0 ? 'bg-destructive/10 text-destructive' : ''}`}
              >
                {row.remaining}
              </Badge>
              <span>{row.unit_price.toLocaleString()}</span>
              <span className="font-bold">{row.sold_value.toLocaleString()}</span>
            </div>
          ))}

          <div className="grid grid-cols-8 gap-1 text-xs text-center font-bold border-t pt-1 bg-muted/30 rounded p-1">
            <span className="text-start">{t('common.total')}</span>
            <span>-</span>
            <span>{rows.reduce((s, r) => s + r.loaded, 0)}</span>
            <span>{rows.reduce((s, r) => s + r.sold, 0)}</span>
            <span>{rows.reduce((s, r) => s + r.returned, 0)}</span>
            <span>{rows.reduce((s, r) => s + r.remaining, 0)}</span>
            <span>-</span>
            <span className="text-primary">{rows.reduce((s, r) => s + r.sold_value, 0).toLocaleString()} DA</span>
          </div>
        </div>
      )}

      {(!rows || rows.length === 0) && !isLoading && (
        <p className="text-center text-muted-foreground py-3 text-sm">
          {t('accounting.no_product_movements')}
        </p>
      )}
    </div>
  );
};

export default ProductStockSummary;
