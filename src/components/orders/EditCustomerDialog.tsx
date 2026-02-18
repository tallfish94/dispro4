import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Store, Building2, Warehouse, ChevronDown, ChevronUp } from 'lucide-react';
import { Customer } from '@/types/database';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ALGERIAN_WILAYAS } from '@/data/algerianWilayas';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import LazyLocationPicker from '@/components/map/LazyLocationPicker';
import { useSectors } from '@/hooks/useSectors';

interface EditCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onSuccess: (customer: Customer) => void;
}

const EditCustomerDialog: React.FC<EditCustomerDialogProps> = ({
  open,
  onOpenChange,
  customer,
  onSuccess,
}) => {
  const { sectors } = useSectors();
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [locationType, setLocationType] = useState<'store' | 'warehouse' | 'office'>('store');

  // Load customer data when dialog opens
  useEffect(() => {
    if (open && customer) {
      setName(customer.name || '');
      setStoreName(customer.store_name || '');
      setSectorId(customer.sector_id || '');
      setPhone(customer.phone || '');
      setAddress(customer.address || '');
      setWilaya(customer.wilaya || '');
      setLatitude(customer.latitude);
      setLongitude(customer.longitude);
      setLocationType((customer as any).location_type || 'store');
      setShowMap(false);
    }
  }, [open, customer]);

  const handleLocationChange = (lat: number, lng: number, addressText?: string) => {
    setLatitude(lat);
    setLongitude(lng);
    if (addressText) {
      const parts = addressText.split(',').map(p => p.trim()).filter(Boolean);
      const formattedAddress = parts.join(' - ');
      setAddress(formattedAddress);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customer) return;
    if (!name.trim()) {
      toast.error('الرجاء إدخال اسم العميل');
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('customers')
        .update({
          name: name.trim(),
          store_name: storeName.trim() || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          wilaya: wilaya || null,
          latitude,
          longitude,
          location_type: locationType,
          sector_id: sectorId && sectorId !== 'none' ? sectorId : null,
        })
        .eq('id', customer.id)
        .select()
        .single();

      if (error) throw error;

      toast.success('تم تحديث بيانات العميل بنجاح');
      onSuccess(data);
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating customer:', error);
      toast.error('فشل في تحديث بيانات العميل');
    } finally {
      setIsLoading(false);
    }
  };

  const locationTypes = [
    { value: 'store', label: 'محل', icon: Store },
    { value: 'warehouse', label: 'مخزن', icon: Warehouse },
    { value: 'office', label: 'مكتب', icon: Building2 },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>تعديل بيانات العميل</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">اسم العميل *</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="أدخل اسم العميل"
              className="text-right"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-store-name">اسم المحل</Label>
            <Input
              id="edit-store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="اسم المحل التجاري"
              className="text-right"
            />
          </div>

          {sectors.length > 0 && (
            <div className="space-y-2">
              <Label>السكتور</Label>
              <Select value={sectorId} onValueChange={setSectorId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر السكتور" />
                </SelectTrigger>
                <SelectContent className="bg-popover z-[100]">
                  <SelectItem value="none">بدون سكتور</SelectItem>
                  {sectors.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Input
              id="edit-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0XXX XXX XXX"
              className="text-right"
              dir="ltr"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-wilaya">الولاية</Label>
            <Select value={wilaya} onValueChange={setWilaya}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الولاية" />
              </SelectTrigger>
              <SelectContent position="popper" className="z-[100] bg-popover max-h-60">
                {ALGERIAN_WILAYAS.map((w) => (
                  <SelectItem key={w.code} value={w.name}>{w.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-address">العنوان</Label>
            <Input
              id="edit-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="أدخل العنوان"
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label>نوع الموقع</Label>
            <div className="grid grid-cols-3 gap-2">
              {locationTypes.map((type) => (
                <Button
                  key={type.value}
                  type="button"
                  variant={locationType === type.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setLocationType(type.value as any)}
                  className="flex flex-col h-14 gap-1"
                >
                  <type.icon className="w-4 h-4" />
                  <span className="text-xs">{type.label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Location Picker */}
          <Collapsible open={showMap} onOpenChange={setShowMap}>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline" className="w-full justify-between">
                <span>تحديد الموقع على الخريطة</span>
                {showMap ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <div className="h-64 rounded-lg overflow-hidden border">
                <LazyLocationPicker
                  onLocationChange={handleLocationChange}
                  latitude={latitude}
                  longitude={longitude}
                  defaultWilaya={wilaya || undefined}
                />
              </div>
              {latitude && longitude && (
                <p className="text-xs text-muted-foreground mt-1 text-center">
                  الإحداثيات: {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              )}
            </CollapsibleContent>
          </Collapsible>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
            حفظ التعديلات
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditCustomerDialog;
