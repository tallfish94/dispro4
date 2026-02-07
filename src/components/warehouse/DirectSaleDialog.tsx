import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Plus, Loader2, Trash2, Check, ChevronsUpDown, Info, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';

type PriceSubType = 'price_super_gros' | 'price_gros' | 'price_retail';

interface SaleItem {
  product_id: string;
  quantity: number;
  price_sub_type: PriceSubType;
  discount: number; // discount amount per unit
}

interface FullProduct {
  id: string;
  name: string;
  price_invoice: number | null;
  price_no_invoice: number | null;
  price_super_gros: number | null;
  price_gros: number | null;
  price_retail: number | null;
}

interface StockItem {
  id: string;
  product_id: string;
  quantity: number;
  product?: FullProduct;
}

interface PricingGroupMapping {
  group_id: string;
  product_id: string;
}

interface DirectSaleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stockItems: StockItem[];
}

const DirectSaleDialog: React.FC<DirectSaleDialogProps> = ({ open, onOpenChange, stockItems }) => {
  const { t } = useLanguage();
  const { workerId, activeBranch } = useAuth();
  const queryClient = useQueryClient();

  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [customerPopoverOpen, setCustomerPopoverOpen] = useState(false);
  const [items, setItems] = useState<SaleItem[]>([{ product_id: '', quantity: 1, price_sub_type: 'price_gros', discount: 0 }]);
  const [paymentType, setPaymentType] = useState<'with_invoice' | 'without_invoice'>('with_invoice');
  const [isSaving, setIsSaving] = useState(false);
  const [pricingGroupMappings, setPricingGroupMappings] = useState<PricingGroupMapping[]>([]);
  const [allProducts, setAllProducts] = useState<FullProduct[]>([]);

  useEffect(() => {
    if (open) {
      fetchCustomers();
      fetchPricingData();
    }
  }, [open, activeBranch]);

  const fetchCustomers = async () => {
    let query = supabase.from('customers').select('id, name').order('name').limit(500);
    if (activeBranch) query = query.eq('branch_id', activeBranch.id);
    const { data } = await query;
    setCustomers(data || []);
  };

  const fetchPricingData = async () => {
    const [mappingsRes, productsRes] = await Promise.all([
      supabase.from('product_pricing_groups').select('group_id, product_id'),
      supabase.from('products').select('id, name, price_invoice, price_no_invoice, price_super_gros, price_gros, price_retail'),
    ]);
    setPricingGroupMappings(mappingsRes.data || []);
    setAllProducts(productsRes.data || []);
  };

  // Build effective prices considering pricing groups
  const getEffectiveProduct = useMemo(() => {
    return (productId: string): FullProduct | undefined => {
      // Find product directly from stock or all products
      const stockProduct = stockItems.find(s => s.product_id === productId)?.product;
      const directProduct = stockProduct || allProducts.find(p => p.id === productId);
      if (!directProduct) return undefined;

      // Check if product belongs to a pricing group
      const mapping = pricingGroupMappings.find(m => m.product_id === productId);
      if (!mapping) return directProduct;

      // Find all products in same group
      const groupProductIds = pricingGroupMappings
        .filter(m => m.group_id === mapping.group_id)
        .map(m => m.product_id);

      // Find the first product in group that has prices set (group pricing reference)
      const groupProducts = groupProductIds
        .map(id => allProducts.find(p => p.id === id))
        .filter(Boolean) as FullProduct[];

      // Use first product with a price_invoice as reference
      const refProduct = groupProducts.find(p => 
        p.price_invoice !== null && p.price_invoice !== 0
      );

      if (!refProduct || refProduct.id === productId) return directProduct;

      // Inherit prices from reference product where current product has no price
      return {
        ...directProduct,
        price_invoice: directProduct.price_invoice || refProduct.price_invoice,
        price_super_gros: directProduct.price_super_gros || refProduct.price_super_gros,
        price_gros: directProduct.price_gros || refProduct.price_gros,
        price_retail: directProduct.price_retail || refProduct.price_retail,
        price_no_invoice: directProduct.price_no_invoice || refProduct.price_no_invoice,
      };
    };
  }, [stockItems, allProducts, pricingGroupMappings]);

  const getUnitPrice = (item: SaleItem): number => {
    const product = getEffectiveProduct(item.product_id);
    if (!product) return 0;

    if (paymentType === 'with_invoice') {
      return product.price_invoice || 0;
    }
    // Without invoice: use selected sub-type
    return product[item.price_sub_type] || 0;
  };

  const getFinalUnitPrice = (item: SaleItem): number => {
    const base = getUnitPrice(item);
    return Math.max(0, base - (item.discount || 0));
  };

  const selectedCustomerName = customers.find(c => c.id === selectedCustomer)?.name || '';

  const addItem = () => setItems(prev => [...prev, { product_id: '', quantity: 1, price_sub_type: 'price_gros', discount: 0 }]);

  const removeItem = (index: number) => {
    if (items.length > 1) setItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof SaleItem, value: string | number) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const getAvailable = (productId: string) =>
    stockItems.find(s => s.product_id === productId)?.quantity || 0;

  const totalAmount = useMemo(() => {
    return items.reduce((sum, item) => {
      if (!item.product_id) return sum;
      return sum + getFinalUnitPrice(item) * item.quantity;
    }, 0);
  }, [items, paymentType, getEffectiveProduct]);

  const handleSave = async () => {
    if (!selectedCustomer) { toast.error(t('orders.select_customer')); return; }
    const validItems = items.filter(i => i.product_id && i.quantity > 0);
    if (validItems.length === 0) { toast.error(t('stock.add_products')); return; }

    for (const item of validItems) {
      const available = getAvailable(item.product_id);
      if (item.quantity > available) {
        const name = stockItems.find(s => s.product_id === item.product_id)?.product?.name || '';
        toast.error(`${name}: ${t('stock.available')} ${available}`);
        return;
      }
    }

    setIsSaving(true);
    try {
      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .insert({
          customer_id: selectedCustomer,
          created_by: workerId!,
          assigned_worker_id: workerId!,
          branch_id: activeBranch?.id || null,
          status: 'delivered',
          payment_type: paymentType,
          payment_status: 'cash',
          total_amount: totalAmount,
          notes: 'بيع مباشر من الشاحنة',
        })
        .select()
        .single();

      if (orderErr) throw orderErr;

      const orderItems = validItems.map(item => {
        const unitPrice = getFinalUnitPrice(item);
        return {
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: unitPrice,
          total_price: unitPrice * item.quantity,
        };
      });

      await supabase.from('order_items').insert(orderItems);

      for (const item of validItems) {
        const ws = stockItems.find(s => s.product_id === item.product_id);
        if (ws) {
          await supabase
            .from('worker_stock')
            .update({ quantity: ws.quantity - item.quantity })
            .eq('id', ws.id);
        }

        await supabase.from('stock_movements').insert({
          product_id: item.product_id,
          branch_id: activeBranch?.id || null,
          quantity: item.quantity,
          movement_type: 'delivery',
          status: 'approved',
          created_by: workerId!,
          worker_id: workerId!,
          order_id: order.id,
          notes: 'بيع مباشر من الشاحنة',
        });
      }

      toast.success(t('stock.direct_sale_success'));
      queryClient.invalidateQueries({ queryKey: ['my-worker-stock'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['assigned-orders'] });
      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      console.error('Direct sale error:', error);
      toast.error(error.message || t('common.error'));
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedCustomer('');
    setItems([{ product_id: '', quantity: 1, price_sub_type: 'price_gros', discount: 0 }]);
    setPaymentType('with_invoice');
  };

  const priceSubTypeLabel = (type: PriceSubType) => {
    switch (type) {
      case 'price_super_gros': return 'سوبر غرو';
      case 'price_gros': return 'غرو';
      case 'price_retail': return 'تجزئة';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{t('stock.direct_sale')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer selection */}
          <div className="space-y-2">
            <Label>{t('orders.select_customer')}</Label>
            <Popover open={customerPopoverOpen} onOpenChange={setCustomerPopoverOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" aria-expanded={customerPopoverOpen} className="w-full justify-between text-right">
                  {selectedCustomer ? selectedCustomerName : t('customers.search')}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0 z-[9999]" align="start" side="bottom" sideOffset={4}>
                <Command filter={(value, search) => value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0}>
                  <CommandInput placeholder={t('customers.search')} className="text-right" dir="rtl" />
                  <CommandList>
                    <CommandEmpty>{t('customers.no_results')}</CommandEmpty>
                    <CommandGroup>
                      {customers.map(c => (
                        <CommandItem key={c.id} value={c.name} onSelect={() => { setSelectedCustomer(c.id); setCustomerPopoverOpen(false); }} className="text-right">
                          <Check className={cn("mr-2 h-4 w-4", selectedCustomer === c.id ? "opacity-100" : "opacity-0")} />
                          {c.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Payment type */}
          <div className="space-y-2">
            <Label>{t('orders.payment_type')}</Label>
            <Select value={paymentType} onValueChange={v => setPaymentType(v as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="with_invoice">{t('orders.with_invoice')}</SelectItem>
                <SelectItem value="without_invoice">{t('orders.without_invoice')}</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Pricing info notes */}
            <div className="flex items-start gap-2 p-2 rounded-md bg-muted/50 text-xs text-muted-foreground">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              {paymentType === 'with_invoice' ? (
                <span>سعر الفاتورة ثابت لجميع الحالات</span>
              ) : (
                <span>بدون فاتورة: يشمل ثلاثة أسعار (سوبر غرو، غرو، تجزئة). سعر التجزئة هو نفسه سعر "بدون فاتورة"</span>
              )}
            </div>
          </div>

          {/* Products */}
          <div className="space-y-3">
            <Label>{t('stock.add_products')}</Label>
            {items.map((item, index) => {
              const available = getAvailable(item.product_id);
              const product = item.product_id ? getEffectiveProduct(item.product_id) : null;
              const basePrice = getUnitPrice(item);
              const finalPrice = getFinalUnitPrice(item);

              return (
                <div key={index} className="border rounded-lg p-3 space-y-2 bg-card">
                  {/* Product select + quantity */}
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Select value={item.product_id} onValueChange={v => updateItem(index, 'product_id', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('stock.product')} />
                        </SelectTrigger>
                        <SelectContent>
                          {stockItems.map(s => (
                            <SelectItem key={s.product_id} value={s.product_id}>
                              {s.product?.name} ({s.quantity})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-20">
                      <Input
                        type="number"
                        min={1}
                        max={available}
                        value={item.quantity}
                        onChange={e => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                        className="text-center"
                      />
                    </div>
                    {items.length > 1 && (
                      <Button variant="ghost" size="icon" onClick={() => removeItem(index)} className="shrink-0">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>

                  {item.product_id && product && (
                    <>
                      {/* Price sub-type for without_invoice */}
                      {paymentType === 'without_invoice' && (
                        <div className="flex gap-1">
                          {(['price_super_gros', 'price_gros', 'price_retail'] as PriceSubType[]).map(type => (
                            <Button
                              key={type}
                              type="button"
                              size="sm"
                              variant={item.price_sub_type === type ? 'default' : 'outline'}
                              className="flex-1 text-xs h-7 px-1"
                              onClick={() => updateItem(index, 'price_sub_type', type)}
                            >
                              {priceSubTypeLabel(type)}
                            </Button>
                          ))}
                        </div>
                      )}

                      {/* Discount input */}
                      <div className="flex items-center gap-2">
                        <Percent className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="text-xs text-muted-foreground shrink-0">تخفيض:</span>
                        <Input
                          type="number"
                          min={0}
                          max={basePrice}
                          value={item.discount || ''}
                          onChange={e => updateItem(index, 'discount', parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className="h-7 text-xs text-center w-24"
                        />
                        <span className="text-xs text-muted-foreground">د.ج / وحدة</span>
                      </div>

                      {/* Price details */}
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">{t('stock.available')}: {available}</span>
                          {item.discount > 0 && (
                            <Badge variant="secondary" className="text-[10px] h-4 px-1">
                              -{item.discount} د.ج
                            </Badge>
                          )}
                        </div>
                        <div className="text-left font-semibold">
                          {item.discount > 0 && (
                            <span className="line-through text-muted-foreground ml-1 font-normal">{basePrice}</span>
                          )}
                          <span className="text-primary">{finalPrice} د.ج</span>
                        </div>
                      </div>

                      {/* Line total */}
                      <div className="flex justify-between text-xs border-t pt-1 border-dashed">
                        <span className="text-muted-foreground">المجموع الفرعي:</span>
                        <span className="font-bold">{(finalPrice * item.quantity).toLocaleString()} د.ج</span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            <Button variant="outline" size="sm" onClick={addItem} className="w-full">
              <Plus className="w-4 h-4 ml-1" />
              {t('stock.add_products')}
            </Button>
          </div>

          {/* Total */}
          {items.some(i => i.product_id) && (
            <div className="flex justify-between items-center p-3 rounded-lg bg-primary/10 font-bold">
              <span>الإجمالي:</span>
              <span className="text-primary text-lg">{totalAmount.toLocaleString()} د.ج</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={handleSave} disabled={isSaving} className="w-full">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
            {t('stock.confirm_sale')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DirectSaleDialog;
