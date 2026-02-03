import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Minus, User, Package, Loader2 } from 'lucide-react';
import { Product, Customer } from '@/types/database';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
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
  const { workerId } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [venteQuantity, setVenteQuantity] = useState(1);
  const [gratuiteQuantity, setGratuiteQuantity] = useState(0);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [showAddCustomer, setShowAddCustomer] = useState(false);

  useEffect(() => {
    if (open) {
      fetchCustomers();
      setVenteQuantity(1);
      setGratuiteQuantity(0);
      setNotes('');
      setSelectedCustomerId('');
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
      toast.error('الرجاء اختيار العميل');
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
      });

      if (error) throw error;

      toast.success(`تم تسجيل ${venteQuantity} مبيعات + ${gratuiteQuantity} مجاني من ${product.name}`);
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
        <DialogContent className="max-w-sm mx-auto" dir="rtl">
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
                العميل
              </Label>
              {isLoadingCustomers ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <div className="flex gap-2">
                  <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="اختر العميل" />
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
                </div>
              )}
            </div>

            {/* Vente Quantity */}
            <div className="space-y-2">
              <Label>كمية المبيعات</Label>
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
              <Label>الكمية المجانية</Label>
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

            {/* Notes */}
            <div className="space-y-2">
              <Label>ملاحظات (اختياري)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="أضف ملاحظات..."
                className="resize-none text-right"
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
                  <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                  جاري التسجيل...
                </>
              ) : (
                'تسجيل البرومو'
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
