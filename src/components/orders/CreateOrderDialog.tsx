import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { 
  ShoppingCart, Plus, Minus, Loader2, User, 
  Receipt, ReceiptText, UserPlus, Edit2, XCircle, Package, Check, ChevronsUpDown, Stamp, AlertCircle
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useCreateOrder, useMyOrders } from '@/hooks/useOrders';
import { Customer, Product, PaymentType } from '@/types/database';
import ProductQuantityDialog from './ProductQuantityDialog';
import DeliveryWorkerSelect from './DeliveryWorkerSelect';
import AddCustomerDialog from '@/components/promo/AddCustomerDialog';
import EditCustomerDialog from './EditCustomerDialog';
import CustomerRecentOrders from './CustomerRecentOrders';
import { cn } from '@/lib/utils';

interface CreateOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface OrderItemWithPrice {
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

const CreateOrderDialog: React.FC<CreateOrderDialogProps> = ({ open, onOpenChange }) => {
  const { workerId, activeBranch } = useAuth();
  const createOrder = useCreateOrder();
  const { data: orders } = useMyOrders();

  // Data states
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [stampPrice, setStampPrice] = useState<number | null>(null);
  const [stampType, setStampType] = useState<'value' | 'percentage'>('value');

  // Form states
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState<OrderItemWithPrice[]>([]);
  const [notes, setNotes] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('with_invoice');
  const [selectedDeliveryWorker, setSelectedDeliveryWorker] = useState('');
  
  // Search and dialogs
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [showAddCustomerDialog, setShowAddCustomerDialog] = useState(false);
  const [showEditCustomerDialog, setShowEditCustomerDialog] = useState(false);
  const [showQuantityDialog, setShowQuantityDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Derived data
  const selectedCustomer = useMemo(() => 
    customers.find(c => c.id === selectedCustomerId), 
    [customers, selectedCustomerId]
  );


  // Fetch data when dialog opens
  useEffect(() => {
    if (open && workerId) {
      fetchData();
    }
  }, [open, workerId, activeBranch]);

  const fetchData = async () => {
    setIsLoadingData(true);
    try {
      let customersQuery = supabase.from('customers').select('*').order('name');
      
      if (activeBranch) {
        customersQuery = customersQuery.eq('branch_id', activeBranch.id);
      }
      
      const [customersRes, productsRes, stampPriceRes, stampTypeRes] = await Promise.all([
        customersQuery,
        supabase.from('products').select('*').eq('is_active', true).order('name'),
        supabase.from('settings').select('value').eq('key', 'stamp_price').is('branch_id', null).maybeSingle(),
        supabase.from('settings').select('value').eq('key', 'stamp_type').is('branch_id', null).maybeSingle(),
      ]);

      if (customersRes.error) throw customersRes.error;
      if (productsRes.error) throw productsRes.error;

      setCustomers(customersRes.data || []);
      setProducts(productsRes.data || []);
      
      if (stampPriceRes.data) {
        setStampPrice(Number(stampPriceRes.data.value));
      }
      if (stampTypeRes.data) {
        setStampType(stampTypeRes.data.value === 1 ? 'percentage' : 'value');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('تعذر جلب البيانات');
    } finally {
      setIsLoadingData(false);
    }
  };

  const resetForm = useCallback(() => {
    setSelectedCustomerId('');
    setOrderItems([]);
    setNotes('');
    setDeliveryDate('');
    setPaymentType('with_invoice');
    setSelectedDeliveryWorker('');
    setCustomerDropdownOpen(false);
  }, []);

  const handleClose = useCallback((isOpen: boolean) => {
    if (!isOpen) {
      resetForm();
    }
    onOpenChange(isOpen);
  }, [onOpenChange, resetForm]);

  // Product handlers
  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setShowQuantityDialog(true);
  };

  const getProductPrice = (product: Product): number => {
    if (paymentType === 'with_invoice') {
      return product.price_invoice || 0;
    }
    return product.price_no_invoice || 0;
  };

  const handleAddProductWithQuantity = (productId: string, quantity: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const unitPrice = getProductPrice(product);
    
    setOrderItems(prev => {
      const existing = prev.find(item => item.productId === productId);
      if (existing) {
        const newQuantity = existing.quantity + quantity;
        return prev.map(item => 
          item.productId === productId 
            ? { ...item, quantity: newQuantity, totalPrice: newQuantity * unitPrice }
            : item
        );
      }
      return [...prev, { productId, quantity, unitPrice, totalPrice: quantity * unitPrice }];
    });
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setOrderItems(prev => 
      prev.map(item => {
        if (item.productId === productId) {
          const newQuantity = item.quantity + delta;
          if (newQuantity > 0) {
            return { ...item, quantity: newQuantity, totalPrice: newQuantity * item.unitPrice };
          }
        }
        return item;
      }).filter(item => item.quantity > 0)
    );
  };

  const handleRemoveProduct = (productId: string) => {
    setOrderItems(prev => prev.filter(item => item.productId !== productId));
  };

  const getProductName = (productId: string) => {
    return products.find(p => p.id === productId)?.name || '';
  };

  // Recalculate prices when payment type changes
  useEffect(() => {
    if (orderItems.length > 0) {
      setOrderItems(prev => prev.map(item => {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          const unitPrice = getProductPrice(product);
          return { ...item, unitPrice, totalPrice: item.quantity * unitPrice };
        }
        return item;
      }));
    }
  }, [paymentType, products]);

  // Calculate totals including stamp price for invoice payments
  const orderTotals = useMemo(() => {
    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = orderItems.reduce((sum, item) => sum + item.totalPrice, 0);
    
    // Calculate stamp amount for invoice payments
    let stampAmount = 0;
    if (paymentType === 'with_invoice' && stampPrice !== null && stampPrice > 0) {
      if (stampType === 'percentage') {
        stampAmount = subtotal * stampPrice / 100;
      } else {
        stampAmount = stampPrice;
      }
    }
    
    const totalAmount = subtotal + stampAmount;
    return { totalItems, subtotal, stampAmount, totalAmount };
  }, [orderItems, paymentType, stampPrice, stampType]);

  // Customer handlers
  const handleNewCustomerAdded = (newCustomer: Customer) => {
    setCustomers(prev => [...prev, newCustomer]);
    setSelectedCustomerId(newCustomer.id);
    setShowAddCustomerDialog(false);
    setCustomerDropdownOpen(false);
  };

  const handleCustomerUpdated = (updatedCustomer: Customer) => {
    setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
    setShowEditCustomerDialog(false);
  };

  // Submit handler
  const handleCreateOrder = async () => {
    if (!selectedCustomerId) {
      toast.error('يرجى اختيار العميل');
      return;
    }
    if (orderItems.length === 0) {
      toast.error('يرجى إضافة منتجات للطلبية');
      return;
    }

    try {
      await createOrder.mutateAsync({
        customerId: selectedCustomerId,
        items: orderItems,
        notes: notes || undefined,
        deliveryDate: deliveryDate || undefined,
        paymentType,
        assignedWorkerId: selectedDeliveryWorker && selectedDeliveryWorker !== 'none' ? selectedDeliveryWorker : undefined,
      });
      
      toast.success('تم إنشاء الطلبية بنجاح');
      handleClose(false);
    } catch (error: any) {
      toast.error(error.message || 'حدث خطأ');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0 gap-0 overflow-hidden" dir="rtl">
          <DialogHeader className="p-4 pb-2 border-b">
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              إنشاء طلبية جديدة
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[calc(90vh-8rem)] px-4">
            <div className="py-4 space-y-5">
              {/* Customer Section */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold">العميل</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-primary hover:text-primary"
                    onClick={() => setShowAddCustomerDialog(true)}
                  >
                    <UserPlus className="w-4 h-4 ml-1" />
                    عميل جديد
                  </Button>
                </div>
                
                {/* Customer Dropdown */}
                <Popover open={customerDropdownOpen} onOpenChange={setCustomerDropdownOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={customerDropdownOpen}
                      className="w-full justify-between h-11"
                      disabled={isLoadingData}
                    >
                      {isLoadingData ? (
                        <span className="flex items-center gap-2 text-muted-foreground">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          جاري التحميل...
                        </span>
                      ) : selectedCustomer ? (
                        <span className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                            {selectedCustomer.name?.charAt(0) || '?'}
                          </div>
                          <span className="truncate">{selectedCustomer.name}</span>
                          {selectedCustomer.wilaya && (
                            <span className="text-xs text-muted-foreground">({selectedCustomer.wilaya})</span>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">اختر عميل...</span>
                      )}
                      <ChevronsUpDown className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 z-[10050]" align="start">
                    <Command>
                      <CommandInput placeholder="ابحث عن عميل..." className="h-10" />
                      <CommandList>
                        <CommandEmpty>
                          <div className="py-4 text-center">
                            <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm text-muted-foreground">لا يوجد عملاء</p>
                          </div>
                        </CommandEmpty>
                        <CommandGroup>
                          {customers.map((customer) => (
                            <CommandItem
                              key={customer.id}
                              value={`${customer.name} ${customer.wilaya || ''} ${customer.phone || ''}`}
                              onSelect={() => {
                                setSelectedCustomerId(customer.id);
                                setCustomerDropdownOpen(false);
                              }}
                              className="flex items-center gap-3 py-2.5"
                            >
                              <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                                selectedCustomerId === customer.id
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-muted-foreground"
                              )}>
                                {customer.name?.charAt(0) || '?'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{customer.name}</p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {customer.wilaya}
                                  {customer.phone && ` • ${customer.phone}`}
                                </p>
                              </div>
                              <Check
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  selectedCustomerId === customer.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                {/* Selected Customer Info */}
                {selectedCustomer && (
                  <div className="p-3 bg-muted/50 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                          {selectedCustomer.name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="font-bold">{selectedCustomer.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {selectedCustomer.wilaya}
                            {selectedCustomer.phone && ` • ${selectedCustomer.phone}`}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setShowEditCustomerDialog(true)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    {orders && orders.length > 0 && (
                      <CustomerRecentOrders
                        customerId={selectedCustomerId}
                        orders={orders}
                        maxOrders={5}
                      />
                    )}
                  </div>
                )}
              </section>

              {/* Payment Type */}
              <section className="space-y-3">
                <Label className="text-base font-semibold">طريقة الشراء</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={paymentType === 'with_invoice' ? 'default' : 'outline'}
                    className="h-16 flex flex-col gap-1.5"
                    onClick={() => setPaymentType('with_invoice')}
                  >
                    <Receipt className="w-5 h-5" />
                    <span className="text-sm">بفاتورة</span>
                  </Button>
                  <Button
                    type="button"
                    variant={paymentType === 'without_invoice' ? 'default' : 'outline'}
                    className="h-16 flex flex-col gap-1.5"
                    onClick={() => setPaymentType('without_invoice')}
                  >
                    <ReceiptText className="w-5 h-5" />
                    <span className="text-sm">بدون فاتورة</span>
                  </Button>
                </div>
                
                {/* Stamp Price Reminder */}
                {paymentType === 'with_invoice' && stampPrice !== null && stampPrice > 0 && (
                  <Alert className="bg-amber-500/10 border-amber-500/30">
                    <Stamp className="h-4 w-4 text-amber-600" />
                    <AlertDescription className="text-amber-700 dark:text-amber-400 flex items-center gap-2">
                      <span>تذكير: الطابع الجبائي</span>
                      {stampType === 'value' ? (
                        <span className="font-bold">{stampPrice.toLocaleString('ar-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} دج</span>
                      ) : (
                        <>
                          <span className="font-bold">{stampPrice}%</span>
                          {orderTotals.totalAmount > 0 && (
                            <span className="text-xs">
                              ({(orderTotals.totalAmount * stampPrice / 100).toLocaleString('ar-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} دج)
                            </span>
                          )}
                        </>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
              </section>

              {/* Products */}
              <section className="space-y-3">
                <Label className="text-base font-semibold">المنتجات</Label>
                <div className="grid grid-cols-2 gap-2">
                  {products.map((product) => {
                    const inCart = orderItems.find(item => item.productId === product.id);
                    return (
                      <Button
                        key={product.id}
                        variant={inCart ? 'secondary' : 'outline'}
                        size="sm"
                        onClick={() => handleProductClick(product)}
                        className="text-xs h-auto py-2.5 justify-start"
                      >
                        <Plus className="w-3.5 h-3.5 ml-1.5 shrink-0" />
                        <span className="truncate">{product.name}</span>
                        {inCart && (
                          <Badge variant="default" className="mr-auto text-[10px] px-1.5">
                            {inCart.quantity}
                          </Badge>
                        )}
                      </Button>
                    );
                  })}
                </div>
              </section>

              {/* Selected Items with Order Summary */}
              {orderItems.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-semibold">سلة الطلبية</Label>
                    <Badge variant="secondary" className="text-xs">
                      <Package className="w-3 h-3 ml-1" />
                      {orderTotals.totalItems} قطعة
                    </Badge>
                  </div>
                  <div className="space-y-2 bg-muted/50 rounded-lg p-3">
                    {orderItems.map((item) => (
                      <div key={item.productId} className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <span className="font-medium text-sm truncate block">{getProductName(item.productId)}</span>
                          {item.unitPrice > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {item.unitPrice.toLocaleString()} دج × {item.quantity} = {item.totalPrice.toLocaleString()} دج
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleUpdateQuantity(item.productId, -1)}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleUpdateQuantity(item.productId, 1)}
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveProduct(item.productId)}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    {/* Order Summary */}
                    <div className="pt-3 mt-3 border-t border-border/50">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">إجمالي المنتجات:</span>
                        <span className="font-medium">{orderItems.length} منتج</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">إجمالي القطع:</span>
                        <span className="font-medium">{orderTotals.totalItems} قطعة</span>
                      </div>
                      {orderTotals.subtotal > 0 && (
                        <>
                          <div className="flex items-center justify-between text-sm mt-1">
                            <span className="text-muted-foreground">المجموع الفرعي:</span>
                            <span className="font-medium">{orderTotals.subtotal.toLocaleString()} دج</span>
                          </div>
                          {orderTotals.stampAmount > 0 && (
                            <div className="flex items-center justify-between text-sm text-amber-600 dark:text-amber-400">
                              <span className="flex items-center gap-1">
                                <Stamp className="w-3 h-3" />
                                الطابع الجبائي{stampType === 'percentage' ? ` (${stampPrice}%)` : ''}:
                              </span>
                              <span className="font-medium">{orderTotals.stampAmount.toLocaleString('ar-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} دج</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-base font-bold mt-2 pt-2 border-t border-border/50">
                            <span>المبلغ الإجمالي:</span>
                            <span className="text-primary">{orderTotals.totalAmount.toLocaleString('ar-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} دج</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* Delivery Worker */}
              <DeliveryWorkerSelect
                customerBranchId={selectedCustomer?.branch_id || null}
                value={selectedDeliveryWorker}
                onChange={setSelectedDeliveryWorker}
              />

              {/* Delivery Date */}
              <section className="space-y-2">
                <Label>تاريخ التوصيل (اختياري)</Label>
                <Input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
              </section>

              {/* Notes */}
              <section className="space-y-2">
                <Label>ملاحظات (اختياري)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي ملاحظات إضافية..."
                  rows={2}
                />
              </section>
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="p-4 border-t bg-background">
            <Button 
              onClick={handleCreateOrder} 
              className="w-full h-12 text-base"
              disabled={createOrder.isPending || !selectedCustomerId || orderItems.length === 0}
            >
              {createOrder.isPending ? (
                <Loader2 className="w-5 h-5 ml-2 animate-spin" />
              ) : (
                <ShoppingCart className="w-5 h-5 ml-2" />
              )}
              إنشاء الطلبية
              {orderTotals.totalAmount > 0 ? (
                <Badge variant="secondary" className="mr-2 bg-primary-foreground/20">
                  {orderTotals.totalAmount.toLocaleString()} دج
                </Badge>
              ) : orderItems.length > 0 ? (
                <Badge variant="secondary" className="mr-2 bg-primary-foreground/20">
                  {orderTotals.totalItems}
                </Badge>
              ) : null}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sub-dialogs */}
      <ProductQuantityDialog
        open={showQuantityDialog}
        onOpenChange={setShowQuantityDialog}
        product={selectedProduct}
        onConfirm={handleAddProductWithQuantity}
      />

      <AddCustomerDialog
        open={showAddCustomerDialog}
        onOpenChange={setShowAddCustomerDialog}
        onSuccess={handleNewCustomerAdded}
      />

      <EditCustomerDialog
        open={showEditCustomerDialog}
        onOpenChange={setShowEditCustomerDialog}
        customer={selectedCustomer || null}
        onSuccess={handleCustomerUpdated}
      />
    </>
  );
};

export default CreateOrderDialog;
