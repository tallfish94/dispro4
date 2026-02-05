import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  ShoppingCart, Loader2, Package, User, Calendar, 
  CheckCircle, Clock, Truck, XCircle, UserCheck, Phone, MapPin, ChevronDown, ChevronUp, Navigation, Search
} from 'lucide-react';
import { toast } from 'sonner';
import { useAssignedOrders, useOrderItems, useUpdateOrderStatus } from '@/hooks/useOrders';
import { useLogActivity } from '@/hooks/useActivityLogs';
import { OrderStatus } from '@/types/database';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import LazyCustomerLocationView from '@/components/map/LazyCustomerLocationView';
import OrderSearchDialog from '@/components/orders/OrderSearchDialog';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', icon: Clock },
  assigned: { label: 'تم التعيين', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', icon: UserCheck },
  in_progress: { label: 'قيد التوصيل', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400', icon: Truck },
  delivered: { label: 'تم التوصيل', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', icon: XCircle },
};

const MyDeliveries: React.FC = () => {
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  
  const { data: orders, isLoading } = useAssignedOrders();
  const { data: selectedOrderItems } = useOrderItems(selectedOrderId);
  const updateStatus = useUpdateOrderStatus();
  const logActivity = useLogActivity();

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateStatus.mutateAsync({ orderId, status });
      
      // Log activity
      await logActivity.mutateAsync({
        actionType: 'status_change',
        entityType: 'order',
        entityId: orderId,
        details: { الحالة_الجديدة: STATUS_CONFIG[status].label },
      });
      
      toast.success('تم تحديث حالة الطلبية');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const selectedOrder = orders?.find(o => o.id === selectedOrderId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Order Search Dialog */}
      <OrderSearchDialog
        open={showSearchDialog}
        onOpenChange={setShowSearchDialog}
      />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">طلبياتي للتوصيل</h2>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setShowSearchDialog(true)}
        >
          <Search className="w-4 h-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="bg-blue-500/10">
          <CardContent className="p-3 text-center">
            <p className="text-xl font-bold">{orders?.filter(o => o.status === 'assigned').length || 0}</p>
            <p className="text-xs text-muted-foreground">جديدة</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-500/10">
          <CardContent className="p-3 text-center">
            <p className="text-xl font-bold">{orders?.filter(o => o.status === 'in_progress').length || 0}</p>
            <p className="text-xs text-muted-foreground">قيد التوصيل</p>
          </CardContent>
        </Card>
        <Card className="bg-green-500/10">
          <CardContent className="p-3 text-center">
            <p className="text-xl font-bold">{orders?.filter(o => o.status === 'delivered').length || 0}</p>
            <p className="text-xs text-muted-foreground">تم التوصيل</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {orders?.map((order) => {
          const StatusIcon = STATUS_CONFIG[order.status]?.icon || Clock;
          const isActive = order.status === 'assigned' || order.status === 'in_progress';
          
          return (
            <Card key={order.id} className={isActive ? 'border-primary/50' : ''}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    {/* Customer Info */}
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="font-bold">{order.customer?.name}</span>
                    </div>
                    
                    {order.customer?.phone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Phone className="w-3 h-3" />
                        <a href={`tel:${order.customer.phone}`} className="text-primary">
                          {order.customer.phone}
                        </a>
                      </div>
                    )}
                    
                    {order.customer?.address && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <MapPin className="w-3 h-3" />
                        <span>{order.customer.address}</span>
                        {order.customer.wilaya && <span>- {order.customer.wilaya}</span>}
                      </div>
                    )}
                    
                    <Badge className={STATUS_CONFIG[order.status]?.color}>
                      <StatusIcon className="w-3 h-3 ml-1" />
                      {STATUS_CONFIG[order.status]?.label}
                    </Badge>
                    
                    {order.delivery_date && (
                      <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(order.delivery_date), 'dd MMMM yyyy', { locale: ar })}
                      </div>
                    )}
                    
                    {order.notes && (
                      <p className="text-sm text-muted-foreground mt-2 bg-muted/50 p-2 rounded">
                        {order.notes}
                      </p>
                    )}
                    
                    <p className="text-xs text-muted-foreground mt-2">
                      من: {order.created_by_worker?.full_name} • {format(new Date(order.created_at), 'dd/MM HH:mm')}
                    </p>
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedOrderId(order.id);
                        setShowDetailsDialog(true);
                      }}
                    >
                      <Package className="w-4 h-4" />
                    </Button>
                    
                    {order.status === 'assigned' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(order.id, 'in_progress')}
                        disabled={updateStatus.isPending}
                      >
                        <Truck className="w-4 h-4" />
                      </Button>
                    )}
                    
                    {order.status === 'in_progress' && (
                      <>
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleUpdateStatus(order.id, 'delivered')}
                          disabled={updateStatus.isPending}
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                          disabled={updateStatus.isPending}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {(!orders || orders.length === 0) && (
          <div className="text-center py-12 text-muted-foreground">
            <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>لا توجد طلبيات معينة لك</p>
          </div>
        )}
      </div>

      {/* Order Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle>تفاصيل الطلبية</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Customer Details */}
            {selectedOrder?.customer && (
              <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                <p className="font-bold">{selectedOrder.customer.name}</p>
                {selectedOrder.customer.phone && (
                  <a href={`tel:${selectedOrder.customer.phone}`} className="flex items-center gap-2 text-primary">
                    <Phone className="w-4 h-4" />
                    {selectedOrder.customer.phone}
                  </a>
                )}
                {selectedOrder.customer.address && (
                  <p className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4" />
                    {selectedOrder.customer.address}
                  </p>
                )}
              </div>
            )}
            
            {/* Customer Location Map */}
            {selectedOrder?.customer?.latitude && selectedOrder?.customer?.longitude && (
              <Collapsible defaultOpen>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between border-primary/30 hover:bg-primary/5"
                  >
                    <span className="flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-primary" />
                      <span>موقع العميل على الخريطة</span>
                    </span>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3">
                  <LazyCustomerLocationView
                    latitude={selectedOrder.customer.latitude}
                    longitude={selectedOrder.customer.longitude}
                    customerName={selectedOrder.customer.name}
                    address={selectedOrder.customer.address || undefined}
                  />
                </CollapsibleContent>
              </Collapsible>
            )}
            
            {/* Items */}
            <div className="space-y-2">
              <p className="font-bold">المنتجات:</p>
              {selectedOrderItems?.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="font-medium">{item.product?.name}</span>
                  <Badge variant="secondary">{item.quantity} صندوق</Badge>
                </div>
              ))}
              {(!selectedOrderItems || selectedOrderItems.length === 0) && (
                <p className="text-center text-muted-foreground py-4">لا توجد منتجات</p>
              )}
            </div>

            {/* Status Update */}
            {selectedOrder && (selectedOrder.status === 'assigned' || selectedOrder.status === 'in_progress') && (
              <div className="space-y-2">
                <p className="font-bold">تحديث الحالة:</p>
                <Select
                  value={selectedOrder.status}
                  onValueChange={(val) => handleUpdateStatus(selectedOrder.id, val as OrderStatus)}
                  disabled={updateStatus.isPending}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assigned">تم التعيين</SelectItem>
                    <SelectItem value="in_progress">قيد التوصيل</SelectItem>
                    <SelectItem value="delivered">تم التوصيل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyDeliveries;
