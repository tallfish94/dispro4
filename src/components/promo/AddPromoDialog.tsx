import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Plus, Minus, User, Package, Loader2, Gift, Trash2 } from 'lucide-react';
import { Product, Customer } from '@/types/database';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import AddCustomerDialog from './AddCustomerDialog';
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
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = role === 'admin';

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

  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;
    
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', customerToDelete.id);

      if (error) throw error;

      toast.success('تم حذف العميل بنجاح');
      setCustomers(prev => prev.filter(c => c.id !== customerToDelete.id));
      if (selectedCustomerId === customerToDelete.id) {
        setSelectedCustomerId('');
      }
      setCustomerToDelete(null);
    } catch (error: any) {
      console.error('Error deleting customer:', error);
      if (error.message?.includes('violates foreign key constraint')) {
        toast.error('لا يمكن حذف العميل لأنه مرتبط ببرومو');
      } else {
        toast.error(error.message || 'فشل حذف العميل');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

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
                  <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder={t('promos.select_customer')} />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50">
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowAddCustomer(true)}
                    className="shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                  {selectedCustomerId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setCustomerToDelete(selectedCustomer || null)}
                      className="shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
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

      {/* Delete Customer Confirmation */}
      <AlertDialog open={!!customerToDelete} onOpenChange={(open) => !open && setCustomerToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف العميل</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف العميل "{customerToDelete?.name}"؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCustomer}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  جاري الحذف...
                </>
              ) : (
                'حذف'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AddPromoDialog;