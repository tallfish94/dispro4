import React, { useMemo } from 'react';
import { OrderWithDetails } from '@/types/database';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { ShoppingCart, Clock, CheckCircle, Truck, XCircle, Package } from 'lucide-react';

interface CustomerRecentOrdersProps {
  customerId: string;
  orders: OrderWithDetails[];
  maxOrders?: number;
}

const STATUS_CONFIG = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', icon: Clock },
  assigned: { label: 'تم التعيين', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', icon: Package },
  in_progress: { label: 'قيد التوصيل', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400', icon: Truck },
  delivered: { label: 'تم التوصيل', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', icon: XCircle },
};

const CustomerRecentOrders: React.FC<CustomerRecentOrdersProps> = ({
  customerId,
  orders,
  maxOrders = 3,
}) => {
  const customerOrders = useMemo(() => {
    return orders
      .filter(order => order.customer_id === customerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, maxOrders);
  }, [orders, customerId, maxOrders]);

  if (customerOrders.length === 0) {
    return (
      <div className="text-center py-3 text-muted-foreground text-sm">
        <ShoppingCart className="w-5 h-5 mx-auto mb-1 opacity-50" />
        لا توجد طلبيات سابقة لهذا العميل
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
        <ShoppingCart className="w-3 h-3" />
        آخر {customerOrders.length} طلبيات
      </p>
      <div className="space-y-1.5">
        {customerOrders.map((order) => {
          const status = STATUS_CONFIG[order.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
          const StatusIcon = status.icon;
          
          return (
            <div
              key={order.id}
              className="flex items-center justify-between p-2 bg-muted/30 rounded-md text-xs"
            >
              <div className="flex items-center gap-2">
                <StatusIcon className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">
                  {format(new Date(order.created_at), 'dd MMM', { locale: ar })}
                </span>
              </div>
              <Badge variant="secondary" className={`text-[10px] px-1.5 py-0.5 ${status.color}`}>
                {status.label}
              </Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CustomerRecentOrders;
