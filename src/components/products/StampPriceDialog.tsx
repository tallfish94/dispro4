import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Stamp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface StampPriceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const StampPriceDialog: React.FC<StampPriceDialogProps> = ({ open, onOpenChange }) => {
  const [stampPrice, setStampPrice] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [existingId, setExistingId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchStampPrice();
    }
  }, [open]);

  const fetchStampPrice = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .eq('key', 'stamp_price')
        .is('branch_id', null)
        .maybeSingle();

      if (error) throw error;
      
      if (data) {
        setStampPrice(data.value.toString());
        setExistingId(data.id);
      } else {
        setStampPrice('');
        setExistingId(null);
      }
    } catch (error) {
      console.error('Error fetching stamp price:', error);
      toast.error('فشل تحميل سعر الطابع');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const price = parseFloat(stampPrice);
    if (isNaN(price) || price < 0) {
      toast.error('الرجاء إدخال سعر صحيح');
      return;
    }

    setIsSaving(true);
    try {
      if (existingId) {
        const { error } = await supabase
          .from('settings')
          .update({ value: price })
          .eq('id', existingId);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('settings')
          .insert({ key: 'stamp_price', value: price, branch_id: null });
        
        if (error) throw error;
      }

      toast.success('تم حفظ سعر الطابع بنجاح');
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error saving stamp price:', error);
      toast.error(error.message || 'فشل حفظ سعر الطابع');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Stamp className="w-5 h-5" />
            سعر الطابع الجبائي
          </DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label>سعر الطابع (دج)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={stampPrice}
                onChange={(e) => setStampPrice(e.target.value)}
                placeholder="0.00"
                className="text-right"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                يظهر هذا السعر كتذكير عند اختيار طريقة الدفع "بفاتورة"
              </p>
            </div>
            
            <Button type="submit" className="w-full" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                'حفظ'
              )}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StampPriceDialog;
