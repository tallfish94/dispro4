import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Plus, Minus, User, Package, Loader2, Gift, Check, ChevronsUpDown } from 'lucide-react';
import { Product, Customer } from '@/types/database';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import AddCustomerDialog from './AddCustomerDialog';
import { cn } from '@/lib/utils';
interface AddPromoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onSuccess: () => void;
}

const AddPromoDialog: React.FC<AddPromoDialogProps> = ({
  open,
  onOpenChange,
  product,
  onSuccess,
}) => {
  const { workerId, role } = useAuth();
  const { t } = useLanguage();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [venteQuantity, setVenteQuantity] = useState(1);
  const [gratuiteQuantity, setGratuiteQuantity] = useState(0);
  const [notes, setNotes] = useState('');
  const [hasBonus, setHasBonus] = useState(false);
  const [bonusAmount, setBonusAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);

  const isAdmin = role === 'admin';
  
  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  useEffect(() => {
    if (open) {
      fetchCustomers();
      setVenteQuantity(1);
      setGratuiteQuantity(0);
      setNotes('');
      setSelectedCustomerId('');
      setHasBonus(false);
      setBonusAmount('');
    }
  }, [open]);

  const fetchCustomers = async () => {
    setIsLoadingCustomers(true);
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('name');

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast.error('فشل تحميل قائمة العملاء');
    } finally {
      setIsLoadingCustomers(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCustomerId) {
      toast.error(t('promos.select_customer'));
      return;
    }

    if (!workerId || !product) {
      toast.error('خطأ في البيانات');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.from('promos').insert({
        worker_id: workerId,
        customer_id: selectedCustomerId,
        product_id: product.id,
        vente_quantity: venteQuantity,
        gratuite_quantity: gratuiteQuantity,
        notes: notes.trim() || null,
        has_bonus: hasBonus,
        bonus_amount: hasBonus ? parseInt(bonusAmount) || 0 : 0,
      });

      if (error) throw error;

      const bonusText = hasBonus && bonusAmount ? ` + ${t('promos.has_bonus')} ${bonusAmount} ${t('currency.dzd')}` : '';
      toast.success(`تم تسجيل ${venteQuantity} ${t('promos.sales')} + ${gratuiteQuantity} ${t('promos.free')} من ${product.name}${bonusText}`);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error adding promo:', error);
      toast.error(error.message || 'فشل تسجيل البرومو');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomerAdded = (newCustomer: Customer) => {
    setCustomers(prev => [...prev, newCustomer].sort((a, b) => a.name.localeCompare(b.name)));
    setSelectedCustomerId(newCustomer.id);
    setShowAddCustomer(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm mx-auto max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Package className="w-5 h-5 text-primary" />
              {product?.name}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Customer Selection */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="w-4 h-4" />
                {t('nav.customers')}
              </Label>
              {isLoadingCustomers ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <div className="flex gap-2">
                  <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={customerSearchOpen}
                        className="flex-1 justify-between font-normal"
                      >
                        {selectedCustomer ? selectedCustomer.name : t('promos.select_customer')}
                        <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[280px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder={t('common.search')} className="text-right" dir="rtl" />
                        <CommandList>
                          <CommandEmpty>{t('customers.no_customers')}</CommandEmpty>
                          <CommandGroup>
                            {customers.map((customer) => (
                              <CommandItem
                                key={customer.id}
                                value={customer.name}
                                onSelect={() => {
                                  setSelectedCustomerId(customer.id);
                                  setCustomerSearchOpen(false);
                                }}
                                className="text-right"
                                dir="rtl"
                              >
                                <Check
                                  className={cn(
                                    "me-2 h-4 w-4",
                                    selectedCustomerId === customer.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {customer.name}
                                {customer.wilaya && (
                                  <span className="text-muted-foreground text-xs me-auto">
                                    {customer.wilaya}
                                  </span>
                                )}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowAddCustomer(true)}
                    className="shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>

            {/* Vente Quantity */}
            <div className="space-y-2">
              <Label>{t('promos.sales_quantity')}</Label>
              <div className="flex items-center gap-3 justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setVenteQuantity(Math.max(0, venteQuantity - 1))}
                  disabled={venteQuantity <= 0}
                  className="h-10 w-10 rounded-full"
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <div className="w-16 h-14 flex items-center justify-center bg-secondary rounded-xl">
                  <span className="text-2xl font-bold">{venteQuantity}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setVenteQuantity(venteQuantity + 1)}
                  className="h-10 w-10 rounded-full"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Gratuite Quantity */}
            <div className="space-y-2">
              <Label>{t('promos.free_quantity')}</Label>
              <div className="flex items-center gap-3 justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setGratuiteQuantity(Math.max(0, gratuiteQuantity - 1))}
                  disabled={gratuiteQuantity <= 0}
                  className="h-10 w-10 rounded-full"
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <div className="w-16 h-14 flex items-center justify-center bg-green-100 dark:bg-green-900 rounded-xl">
                  <span className="text-2xl font-bold text-green-600">{gratuiteQuantity}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setGratuiteQuantity(gratuiteQuantity + 1)}
                  className="h-10 w-10 rounded-full"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Admin Only: Bonus Section */}
            {isAdmin && (
              <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-primary" />
                    {t('promos.has_bonus')}
                  </Label>
                  <Switch
                    checked={hasBonus}
                    onCheckedChange={setHasBonus}
                  />
                </div>
                
                {hasBonus && (
                  <div className="space-y-2">
                    <Label>{t('promos.bonus_amount')}</Label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={bonusAmount}
                        onChange={(e) => setBonusAmount(e.target.value)}
                        placeholder={t('promos.bonus_placeholder')}
                        className="text-right pe-12"
                        min="0"
                      />
                      <span className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                        {t('currency.dzd')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <Label>{t('common.notes')} ({t('common.optional')})</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={`${t('common.add')} ${t('common.notes')}...`}
                className="resize-none"
                rows={2}
              />
            </div>

            {/* Submit */}
            <Button
              type="submit"
              className="w-full h-12 text-lg font-bold"
              disabled={isLoading || !selectedCustomerId || (venteQuantity === 0 && gratuiteQuantity === 0)}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 ms-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('promos.add')
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AddCustomerDialog
        open={showAddCustomer}
        onOpenChange={setShowAddCustomer}
        onSuccess={handleCustomerAdded}
      />
    </>
  );
};

export default AddPromoDialog;