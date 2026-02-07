import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { Plus, Loader2, Trash2, Check, ChevronsUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';

interface SaleItem {
  product_id: string;
  quantity: number;
}

interface StockItem {
  id: string;
  product_id: string;
  quantity: number;
  product?: { id: string; name: string; price_invoice: number | null; price_no_invoice: number | null };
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
  const [items, setItems] = useState<SaleItem[]>([{ product_id: '', quantity: 1 }]);
  const [paymentType, setPaymentType] = useState<'with_invoice' | 'without_invoice'>('with_invoice');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchCustomers();
    }
  }, [open, activeBranch]);

  const fetchCustomers = async () => {
    let query = supabase
      .from('customers')
      .select('id, name')
      .order('name')
      .limit(500);
    
    if (activeBranch) {
      query = query.eq('branch_id', activeBranch.id);
    }
    
    const { data, error } = await query;
    if (error) console.error('Error fetching customers:', error);
    setCustomers(data || []);
  };

  const selectedCustomerName = customers.find(c => c.id === selectedCustomer)?.name || '';

  const addItem = () => setItems(prev => [...prev, { product_id: '', quantity: 1 }]);

  const removeItem = (index: number) => {
    if (items.length > 1) setItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof SaleItem, value: string | number) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const getAvailable = (productId: string) =>
    stockItems.find(s => s.product_id === productId)?.quantity || 0;

  const handleSave = async () => {
    if (!selectedCustomer) { toast.error(t('orders.select_customer')); return; }
    const validItems = items.filter(i => i.product_id && i.quantity > 0);
    if (validItems.length === 0) { toast.error(t('stock.add_products')); return; }

    // Check availability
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
      // Calculate total
      const totalAmount = validItems.reduce((sum, item) => {
        const stock = stockItems.find(s => s.product_id === item.product_id);
        const price = paymentType === 'with_invoice'
          ? (stock?.product?.price_invoice || 0)
          : (stock?.product?.price_no_invoice || 0);
        return sum + price * item.quantity;
      }, 0);

      // Create order as delivered directly
      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .insert({
          customer_id: selectedCustomer,
          created_by: workerId!,
          assigned_worker_id: workerId!,
          branch_id: activeBranch?.id || null,
          status: 'delivered',
          payment_type: paymentType,
          payment_status: 'paid',
          total_amount: totalAmount,
          notes: 'بيع مباشر من الشاحنة',
        })
        .select()
        .single();

      if (orderErr) throw orderErr;

      // Insert order items
      const orderItems = validItems.map(item => {
        const stock = stockItems.find(s => s.product_id === item.product_id);
        const unitPrice = paymentType === 'with_invoice'
          ? (stock?.product?.price_invoice || 0)
          : (stock?.product?.price_no_invoice || 0);
        return {
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: unitPrice,
          total_price: unitPrice * item.quantity,
        };
      });

      await supabase.from('order_items').insert(orderItems);

      // Deduct from worker stock & record movements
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
    setItems([{ product_id: '', quantity: 1 }]);
    setPaymentType('with_invoice');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{t('stock.direct_sale')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer selection - Combobox */}
          <div className="space-y-2">
            <Label>{t('orders.select_customer')}</Label>
            <Popover open={customerPopoverOpen} onOpenChange={setCustomerPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={customerPopoverOpen}
                  className="w-full justify-between text-right"
                >
                  {selectedCustomer ? selectedCustomerName : t('customers.search')}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0 z-[9999]" align="start" side="bottom" sideOffset={4}>
                <Command filter={(value, search) => {
                  if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                  return 0;
                }}>
                  <CommandInput placeholder={t('customers.search')} className="text-right" dir="rtl" />
                  <CommandList>
                    <CommandEmpty>{t('customers.no_results')}</CommandEmpty>
                    <CommandGroup>
                      {customers.map(c => (
                        <CommandItem
                          key={c.id}
                          value={c.name}
                          onSelect={() => {
                            setSelectedCustomer(c.id);
                            setCustomerPopoverOpen(false);
                          }}
                          className="text-right"
                        >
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
          </div>

          {/* Products from stock */}
          <div className="space-y-2">
            <Label>{t('stock.add_products')}</Label>
            {items.map((item, index) => {
              const available = getAvailable(item.product_id);
              return (
                <div key={index} className="space-y-1">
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
                      <Button variant="ghost" size="icon" onClick={() => removeItem(index)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                  {item.product_id && (
                    <p className="text-xs text-muted-foreground">{t('stock.available')}: {available}</p>
                  )}
                </div>
              );
            })}
            <Button variant="outline" size="sm" onClick={addItem} className="w-full">
              <Plus className="w-4 h-4 ml-1" />
              {t('stock.add_products')}
            </Button>
          </div>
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
