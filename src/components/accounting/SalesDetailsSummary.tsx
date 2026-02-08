import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Loader2, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface SalesDetailsSummaryProps {
  workerId: string;
  periodStart: string;
  periodEnd: string;
}

interface OrderDetail {
  id: string;
  customer_name: string;
  total_amount: number;
  payment_status: string;
  items: { product_name: string; quantity: number; unit_price: number; total_price: number }[];
}

const paymentStatusColor: Record<string, string> = {
  cash: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  partial: 'bg-orange-100 text-orange-800',
  debt: 'bg-red-100 text-red-800',
};

const SalesDetailsSummary: React.FC<SalesDetailsSummaryProps> = ({ workerId, periodStart, periodEnd }) => {
  const { t } = useLanguage();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['sales-details', workerId, periodStart, periodEnd],
    queryFn: async (): Promise<OrderDetail[]> => {
      const { data: deliveredOrders } = await supabase
        .from('orders')
        .select('id, total_amount, payment_status, customer:customers(name)')
        .eq('assigned_worker_id', workerId)
        .eq('status', 'delivered')
        .gte('updated_at', periodStart)
        .lte('updated_at', periodEnd + 'T23:59:59')
        .order('updated_at', { ascending: false });

      if (!deliveredOrders || deliveredOrders.length === 0) return [];

      const orderIds = deliveredOrders.map(o => o.id);

      const { data: allItems } = await supabase
        .from('order_items')
        .select('order_id, quantity, unit_price, total_price, product:products(name)')
        .in('order_id', orderIds);

      const itemsByOrder: Record<string, any[]> = {};
      allItems?.forEach(item => {
        if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
        itemsByOrder[item.order_id].push({
          product_name: (item as any).product?.name || '',
          quantity: item.quantity,
          unit_price: Number(item.unit_price || 0),
          total_price: Number(item.total_price || 0),
        });
      });

      return deliveredOrders.map(o => ({
        id: o.id,
        customer_name: (o as any).customer?.name || '',
        total_amount: Number(o.total_amount || 0),
        payment_status: o.payment_status || 'pending',
        items: itemsByOrder[o.id] || [],
      }));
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

  if (!orders || orders.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-3 text-sm">
        {t('accounting.no_sales_details')}
      </p>
    );
  }

  const totalSalesAmount = orders.reduce((s, o) => s + o.total_amount, 0);
  const totalItemsCount = orders.reduce((s, o) => s + o.items.reduce((is, i) => is + i.quantity, 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <ShoppingBag className="w-4 h-4 text-primary" />
        <span className="font-semibold text-sm">{t('accounting.sales_details')}</span>
        <Badge variant="secondary" className="text-xs ms-auto">
          {orders.length} {t('accounting.orders_count')}
        </Badge>
      </div>

      {orders.map(order => (
        <div key={order.id} className="border rounded-lg p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm truncate flex-1">{order.customer_name}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge className={`text-[10px] ${paymentStatusColor[order.payment_status] || ''}`}>
                {t(`orders.payment_${order.payment_status}`)}
              </Badge>
              <span className="font-bold text-sm">{order.total_amount.toLocaleString()} DA</span>
            </div>
          </div>

          {order.items.length > 0 && (
            <div className="bg-muted/30 rounded p-1.5 space-y-0.5">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="truncate flex-1">{item.product_name}</span>
                  <div className="flex items-center gap-2 shrink-0 text-muted-foreground">
                    <span>{item.quantity}×</span>
                    <span>{item.unit_price.toLocaleString()}</span>
                    <span className="font-medium text-foreground">{item.total_price.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {order.items.length === 0 && (
            <p className="text-xs text-muted-foreground">{t('accounting.no_items')}</p>
          )}
        </div>
      ))}

      {/* Totals */}
      <div className="border-2 border-primary/20 rounded-lg p-2.5 bg-primary/5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{t('common.total')}</span>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">{totalItemsCount} {t('accounting.pieces')}</span>
            <span className="font-bold text-primary">{totalSalesAmount.toLocaleString()} DA</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesDetailsSummary;
