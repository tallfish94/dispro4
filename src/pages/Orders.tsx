import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Customer, Product, Worker, PaymentType, OrderWithDetails } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ShoppingCart, Plus, Minus, Loader2, Package, User, Calendar, 
  CheckCircle, Clock, Truck, XCircle, UserCheck, Receipt, ReceiptText, Printer,
  Search, UserPlus, MapPin, Edit2
} from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useMyOrders, useCreateOrder, useOrderItems, useAssignOrder, useDeleteOrder } from '@/hooks/useOrders';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import ProductQuantityDialog from '@/components/orders/ProductQuantityDialog';
import DeliveryWorkerSelect from '@/components/orders/DeliveryWorkerSelect';
import PermissionGate from '@/components/auth/PermissionGate';
import OrdersPrintView from '@/components/print/OrdersPrintView';
import PrintOrdersDialog from '@/components/orders/PrintOrdersDialog';
import AddCustomerDialog from '@/components/promo/AddCustomerDialog';
import EditCustomerDialog from '@/components/orders/EditCustomerDialog';
import CustomerRecentOrders from '@/components/orders/CustomerRecentOrders';

const STATUS_CONFIG = {
  pending: { label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', icon: Clock },
  assigned: { label: 'تم التعيين', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', icon: UserCheck },
  in_progress: { label: 'قيد التوصيل', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400', icon: Truck },
  delivered: { label: 'تم التوصيل', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', icon: XCircle },
};

const PAYMENT_TYPE_CONFIG = {
  with_invoice: { label: 'بفاتورة', icon: Receipt, color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  without_invoice: { label: 'بدون فاتورة', icon: ReceiptText, color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
};

const OrdersContent: React.FC = () => {
  const { t } = useLanguage();
  const { workerId, activeBranch } = useAuth();
  
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showQuantityDialog, setShowQuantityDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [orderItems, setOrderItems] = useState<{ productId: string; quantity: number }[]>([]);
  const [notes, setNotes] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('with_invoice');
  const [selectedWorker, setSelectedWorker] = useState<string>('');
  const [selectedDeliveryWorker, setSelectedDeliveryWorker] = useState<string>('');
  
  // Customer search, add and edit
  const [customerSearch, setCustomerSearch] = useState('');
  const [showAddCustomerDialog, setShowAddCustomerDialog] = useState(false);
  const [showEditCustomerDialog, setShowEditCustomerDialog] = useState(false);
  
  // Print state
  const [isPrintReady, setIsPrintReady] = useState(false);
  const [allOrderItems, setAllOrderItems] = useState<Map<string, any[]>>(new Map());
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [filteredOrdersForPrint, setFilteredOrdersForPrint] = useState<OrderWithDetails[]>([]);
  const [printWorkerName, setPrintWorkerName] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  
  const { data: orders, isLoading } = useMyOrders();
  const { data: selectedOrderItems } = useOrderItems(selectedOrderId);
  const createOrder = useCreateOrder();
  const assignOrder = useAssignOrder();
  const deleteOrder = useDeleteOrder();

  // Get selected customer's branch
  const selectedCustomerData = customers.find(c => c.id === selectedCustomer);
  const customerBranchId = selectedCustomerData?.branch_id || null;

  // Filtered customers based on search
  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers;
    const search = customerSearch.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(search) ||
      c.wilaya?.toLowerCase().includes(search) ||
      c.phone?.includes(search) ||
      c.address?.toLowerCase().includes(search)
    );
  }, [customers, customerSearch]);

  useEffect(() => {
    if (workerId) {
      fetchData();
    }
  }, [activeBranch, workerId]);

  // Fallback: ensure customers are loaded when opening the create-order dialog
  useEffect(() => {
    if (!showAddDialog) return;
    if (!workerId) return;
    if (customers.length > 0) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAddDialog]);

  const fetchData = async () => {
    try {
      console.log('Fetching data... activeBranch:', activeBranch, 'workerId:', workerId);
      
      // Build queries
      let customersQuery = supabase.from('customers').select('*').order('name');
      let workersQuery = supabase.from('workers').select('*').eq('is_active', true).order('full_name');
      
      // Apply branch filter if active branch exists
      if (activeBranch) {
        customersQuery = customersQuery.eq('branch_id', activeBranch.id);
        workersQuery = workersQuery.eq('branch_id', activeBranch.id);
      }
      
      const [customersRes, productsRes, workersRes] = await Promise.all([
        customersQuery,
        supabase.from('products').select('*').eq('is_active', true).order('name'),
        workersQuery,
      ]);

      console.log('Customers fetch result:', customersRes.data?.length, 'customers');
      
      if (customersRes.error) {
        console.error('Error fetching customers:', customersRes.error);
        toast.error('تعذر جلب قائمة العملاء');
        throw customersRes.error;
      }
      setCustomers(customersRes.data || []);
      if (productsRes.data) setProducts(productsRes.data);
      if (workersRes.data) setWorkers(workersRes.data.filter(w => w.role === 'worker'));
    } catch (error) {
      console.error('Error in fetchData:', error);
    }
  };

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setShowQuantityDialog(true);
  };

  const handleAddProductWithQuantity = (productId: string, quantity: number) => {
    const existing = orderItems.find(item => item.productId === productId);
    if (existing) {
      setOrderItems(orderItems.map(item => 
        item.productId === productId 
          ? { ...item, quantity: item.quantity + quantity }
          : item
      ));
    } else {
      setOrderItems([...orderItems, { productId, quantity }]);
    }
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setOrderItems(orderItems.map(item => {
      if (item.productId === productId) {
        const newQuantity = item.quantity + delta;
        return newQuantity > 0 ? { ...item, quantity: newQuantity } : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleRemoveProduct = (productId: string) => {
    setOrderItems(orderItems.filter(item => item.productId !== productId));
  };

  const handleCreateOrder = async () => {
    if (!selectedCustomer) {
      toast.error('يرجى اختيار العميل');
      return;
    }
    if (orderItems.length === 0) {
      toast.error('يرجى إضافة منتجات للطلبية');
      return;
    }

    try {
      await createOrder.mutateAsync({
        customerId: selectedCustomer,
        items: orderItems,
        notes: notes || undefined,
        deliveryDate: deliveryDate || undefined,
        paymentType,
        assignedWorkerId: selectedDeliveryWorker && selectedDeliveryWorker !== 'none' ? selectedDeliveryWorker : undefined,
      });
      
      toast.success('تم إنشاء الطلبية بنجاح');
      setShowAddDialog(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleAssignOrder = async () => {
    if (!selectedOrderId || !selectedWorker) return;

    try {
      await assignOrder.mutateAsync({
        orderId: selectedOrderId,
        workerId: selectedWorker,
      });
      toast.success('تم تعيين العامل بنجاح');
      setShowAssignDialog(false);
      setSelectedWorker('');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrder.mutateAsync(orderId);
      toast.success('تم حذف الطلبية');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const resetForm = () => {
    setSelectedCustomer('');
    setOrderItems([]);
    setNotes('');
    setDeliveryDate('');
    setPaymentType('with_invoice');
    setSelectedDeliveryWorker('');
    setCustomerSearch('');
  };

  // Handle new customer added
  const handleNewCustomerAdded = (newCustomer: Customer) => {
    setCustomers(prev => [...prev, newCustomer]);
    setSelectedCustomer(newCustomer.id);
    setShowAddCustomerDialog(false);
    setCustomerSearch('');
  };

  // Handle customer updated
  const handleCustomerUpdated = (updatedCustomer: Customer) => {
    setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
    setShowEditCustomerDialog(false);
  };

  const getProductName = (productId: string) => {
    return products.find(p => p.id === productId)?.name || '';
  };

  // Handle print with filter options
  const handlePrint = async (filterWorkerId: string | null, printPerWorker: boolean, filteredOrders: OrderWithDetails[]) => {
    if (!filteredOrders || filteredOrders.length === 0) {
      toast.error('لا توجد طلبات للطباعة');
      return;
    }

    try {
      // Fetch all order items for filtered orders
      const orderIds = filteredOrders.map(o => o.id);
      const { data: items, error } = await supabase
        .from('order_items')
        .select('*, product:products(*)')
        .in('order_id', orderIds);

      if (error) throw error;

      // Group items by order_id
      const itemsMap = new Map<string, any[]>();
      items?.forEach(item => {
        const existing = itemsMap.get(item.order_id) || [];
        existing.push(item);
        itemsMap.set(item.order_id, existing);
      });

      setAllOrderItems(itemsMap);

      if (printPerWorker) {
        // Print separate pages for each worker
        const workersWithOrders = workers.filter(worker => 
          filteredOrders.some(order => order.assigned_worker_id === worker.id)
        );

        for (const worker of workersWithOrders) {
          const workerOrders = filteredOrders.filter(o => o.assigned_worker_id === worker.id);
          setFilteredOrdersForPrint(workerOrders);
          setPrintWorkerName(worker.full_name);
          setIsPrintReady(true);

          await new Promise(resolve => setTimeout(resolve, 150));
          window.print();
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        setIsPrintReady(false);
        setPrintWorkerName(null);
      } else {
        // Use the already filtered orders from dialog
        let workerName: string | null = null;

        if (filterWorkerId === 'unassigned') {
          workerName = 'طلبات بدون عامل';
        } else if (filterWorkerId) {
          workerName = workers.find(w => w.id === filterWorkerId)?.full_name || null;
        }

        setFilteredOrdersForPrint(filteredOrders);
        setPrintWorkerName(workerName);
        setIsPrintReady(true);

        // Wait for render then print
        setTimeout(() => {
          window.print();
          setIsPrintReady(false);
          setPrintWorkerName(null);
        }, 100);
      }
    } catch (error: any) {
      toast.error('حدث خطأ أثناء تحضير الطباعة');
      console.error(error);
    }
  };

  // Handle CSV export
  const handleExportCSV = async (filteredOrders: OrderWithDetails[]) => {
    if (!filteredOrders || filteredOrders.length === 0) {
      toast.error('لا توجد طلبات للتصدير');
      return;
    }

    try {
      // Fetch all order items for filtered orders
      const orderIds = filteredOrders.map(o => o.id);
      const { data: items, error } = await supabase
        .from('order_items')
        .select('*, product:products(*)')
        .in('order_id', orderIds);

      if (error) throw error;

      // Group items by order_id
      const itemsMap = new Map<string, any[]>();
      items?.forEach(item => {
        const existing = itemsMap.get(item.order_id) || [];
        existing.push(item);
        itemsMap.set(item.order_id, existing);
      });

      // Build CSV header
      const productNames = products.map(p => p.name);
      const headers = ['رقم الطلب', 'العميل', 'الهاتف', 'العنوان', 'عامل التوصيل', 'تاريخ التوصيل', 'الحالة', ...productNames];
      
      // Build CSV rows
      const rows = filteredOrders.map(order => {
        const orderItemsData = itemsMap.get(order.id) || [];
        const productQuantities = products.map(product => {
          const item = orderItemsData.find((i: any) => i.product_id === product.id);
          return item?.quantity || 0;
        });

        return [
          order.id.substring(0, 8).toUpperCase(),
          order.customer?.name || '',
          order.customer?.phone || '',
          order.customer?.address || '',
          order.assigned_worker?.full_name || '',
          order.delivery_date || '',
          order.status,
          ...productQuantities
        ];
      });

      // Create CSV content with BOM for Arabic support
      const BOM = '\uFEFF';
      const csvContent = BOM + [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      // Download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `orders_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);

      toast.success('تم تصدير الطلبات بنجاح');
    } catch (error: any) {
      toast.error('حدث خطأ أثناء التصدير');
      console.error(error);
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
      {/* Print View */}
      <OrdersPrintView
        ref={printRef}
        orders={filteredOrdersForPrint.length > 0 ? filteredOrdersForPrint : orders || []}
        orderItems={allOrderItems}
        products={products}
        title={printWorkerName ? `قائمة طلبات - ${printWorkerName}` : 'قائمة الطلبات'}
        isVisible={isPrintReady}
      />

      {/* Print Dialog */}
      <PrintOrdersDialog
        open={showPrintDialog}
        onOpenChange={setShowPrintDialog}
        workers={workers}
        orders={orders || []}
        products={products}
        onPrint={handlePrint}
        onExportCSV={handleExportCSV}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">الطلبيات</h2>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowPrintDialog(true)}
            disabled={!orders || orders.length === 0}
          >
            <Printer className="w-4 h-4 ml-2" />
            طباعة
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm">
                <ShoppingCart className="w-4 h-4 ml-2" />
                طلبية جديدة
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh]" dir="rtl">
            <DialogHeader>
              <DialogTitle>إنشاء طلبية جديدة</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh] pr-4">
              <div className="space-y-4">
                {/* Customer Selection with Search */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>العميل</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-primary"
                      onClick={() => setShowAddCustomerDialog(true)}
                    >
                      <UserPlus className="w-3 h-3 ml-1" />
                      عميل جديد
                    </Button>
                  </div>
                  
                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="ابحث عن عميل..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="pr-9 text-right"
                    />
                  </div>
                  
                  {/* Customer Select */}
                  <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                    <SelectTrigger className="w-full">
                      <User className="w-4 h-4 ml-2" />
                      <SelectValue placeholder="اختر العميل" />
                    </SelectTrigger>
                    <SelectContent position="popper" className="bg-popover z-[100] max-h-60">
                      {filteredCustomers.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                          لا يوجد عملاء
                        </div>
                      ) : (
                        filteredCustomers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.name}{customer.wilaya ? ` (${customer.wilaya})` : ''}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  
                  {/* Show selected customer info with edit button and recent orders */}
                  {selectedCustomerData && (
                    <div className="p-3 bg-muted/50 rounded-lg text-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                            {selectedCustomerData.name?.charAt(0) || '?'}
                          </div>
                          <div>
                            <p className="font-bold">{selectedCustomerData.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {selectedCustomerData.wilaya}
                              {selectedCustomerData.phone && ` • ${selectedCustomerData.phone}`}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => setShowEditCustomerDialog(true)}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                      
                      {/* Recent Orders for this customer */}
                      {orders && orders.length > 0 && (
                        <CustomerRecentOrders
                          customerId={selectedCustomer}
                          orders={orders}
                          maxOrders={3}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Payment Type Selection */}
                <div className="space-y-2">
                  <Label>طريقة الشراء</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant={paymentType === 'with_invoice' ? 'default' : 'outline'}
                      className="h-16 flex flex-col gap-1"
                      onClick={() => setPaymentType('with_invoice')}
                    >
                      <Receipt className="w-5 h-5" />
                      <span>بفاتورة</span>
                    </Button>
                    <Button
                      type="button"
                      variant={paymentType === 'without_invoice' ? 'default' : 'outline'}
                      className="h-16 flex flex-col gap-1"
                      onClick={() => setPaymentType('without_invoice')}
                    >
                      <ReceiptText className="w-5 h-5" />
                      <span>بدون فاتورة</span>
                    </Button>
                  </div>
                </div>

                {/* Products */}
                <div className="space-y-2">
                  <Label>المنتجات</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {products.map((product) => (
                      <Button
                        key={product.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handleProductClick(product)}
                        className="text-xs h-auto py-2"
                      >
                        <Plus className="w-3 h-3 ml-1" />
                        {product.name}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Selected Items */}
                {orderItems.length > 0 && (
                  <div className="space-y-2">
                    <Label>المنتجات المختارة</Label>
                    <div className="space-y-2 bg-muted/50 rounded-lg p-3">
                      {orderItems.map((item) => (
                        <div key={item.productId} className="flex items-center justify-between">
                          <span className="font-medium">{getProductName(item.productId)}</span>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleUpdateQuantity(item.productId, -1)}
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center font-bold">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleUpdateQuantity(item.productId, 1)}
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              onClick={() => handleRemoveProduct(item.productId)}
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Delivery Worker Selection */}
                <DeliveryWorkerSelect
                  customerBranchId={customerBranchId}
                  value={selectedDeliveryWorker}
                  onChange={setSelectedDeliveryWorker}
                />

                {/* Delivery Date */}
                <div className="space-y-2">
                  <Label>تاريخ التوصيل (اختياري)</Label>
                  <Input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>ملاحظات (اختياري)</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="أي ملاحظات إضافية..."
                    className="text-right"
                  />
                </div>

                <Button 
                  onClick={handleCreateOrder} 
                  className="w-full"
                  disabled={createOrder.isPending}
                >
                  {createOrder.isPending ? (
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  ) : (
                    <ShoppingCart className="w-4 h-4 ml-2" />
                  )}
                  إنشاء الطلبية
                </Button>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
        </div>
      </div>
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-primary/10">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{orders?.length || 0}</p>
            <p className="text-sm text-muted-foreground">إجمالي الطلبيات</p>
          </CardContent>
        </Card>
        <Card className="bg-yellow-500/10">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{orders?.filter(o => o.status === 'pending').length || 0}</p>
            <p className="text-sm text-muted-foreground">قيد الانتظار</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {orders?.map((order) => {
          const StatusIcon = STATUS_CONFIG[order.status]?.icon || Clock;
          return (
            <Card key={order.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="font-bold">{order.customer?.name}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={STATUS_CONFIG[order.status]?.color}>
                        <StatusIcon className="w-3 h-3 ml-1" />
                        {STATUS_CONFIG[order.status]?.label}
                      </Badge>
                      
                      {order.payment_type && (
                        <Badge className={PAYMENT_TYPE_CONFIG[order.payment_type]?.color || 'bg-muted'}>
                          {order.payment_type === 'with_invoice' ? (
                            <Receipt className="w-3 h-3 ml-1" />
                          ) : (
                            <ReceiptText className="w-3 h-3 ml-1" />
                          )}
                          {PAYMENT_TYPE_CONFIG[order.payment_type]?.label}
                        </Badge>
                      )}
                    </div>
                    
                    {order.delivery_date && (
                      <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(order.delivery_date), 'dd MMMM yyyy', { locale: ar })}
                      </div>
                    )}
                    
                    {order.assigned_worker && (
                      <div className="flex items-center gap-2 mt-2 text-sm">
                        <UserCheck className="w-4 h-4 text-green-600" />
                        <span>العامل: {order.assigned_worker.full_name}</span>
                      </div>
                    )}
                    
                    <p className="text-xs text-muted-foreground mt-2">
                      {format(new Date(order.created_at), 'dd/MM/yyyy HH:mm', { locale: ar })}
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
                    
                    {order.status === 'pending' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setShowAssignDialog(true);
                          }}
                        >
                          <UserCheck className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() => handleDeleteOrder(order.id)}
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
            <p>لا توجد طلبيات</p>
          </div>
        )}
      </div>

      {/* Order Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle>تفاصيل الطلبية</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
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
        </DialogContent>
      </Dialog>

      {/* Assign Worker Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle>تعيين عامل للطلبية</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedWorker} onValueChange={setSelectedWorker}>
              <SelectTrigger>
                <SelectValue placeholder="اختر العامل" />
              </SelectTrigger>
              <SelectContent>
                {workers.map((worker) => (
                  <SelectItem key={worker.id} value={worker.id}>
                    {worker.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button 
              onClick={handleAssignOrder} 
              className="w-full"
              disabled={assignOrder.isPending || !selectedWorker}
            >
              {assignOrder.isPending ? (
                <Loader2 className="w-4 h-4 ml-2 animate-spin" />
              ) : (
                <UserCheck className="w-4 h-4 ml-2" />
              )}
              تعيين العامل
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Product Quantity Dialog */}
      <ProductQuantityDialog
        open={showQuantityDialog}
        onOpenChange={setShowQuantityDialog}
        product={selectedProduct}
        onConfirm={handleAddProductWithQuantity}
      />

      {/* Add Customer Dialog */}
      <AddCustomerDialog
        open={showAddCustomerDialog}
        onOpenChange={setShowAddCustomerDialog}
        onSuccess={handleNewCustomerAdded}
      />

      {/* Edit Customer Dialog */}
      <EditCustomerDialog
        open={showEditCustomerDialog}
        onOpenChange={setShowEditCustomerDialog}
        customer={selectedCustomerData || null}
        onSuccess={handleCustomerUpdated}
      />
    </div>
  );
};

const Orders: React.FC = () => {
  return (
    <PermissionGate 
      requiredPermissions={['page_orders', 'view_orders', 'create_orders']}
      redirectTo="/"
    >
      <OrdersContent />
    </PermissionGate>
  );
};

export default Orders;
