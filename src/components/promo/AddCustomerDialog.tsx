import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, Loader2, MapPin, ChevronDown, ChevronUp, Store, Building2, Warehouse, CreditCard, User } from 'lucide-react';
import { Customer, Branch } from '@/types/database';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import { ALGERIAN_WILAYAS, DEFAULT_WILAYA } from '@/data/algerianWilayas';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import LazyLocationPicker from '@/components/map/LazyLocationPicker';
import { useSectors } from '@/hooks/useSectors';
import { useCreateDebt } from '@/hooks/useCustomerDebts';
import { useTrackVisit } from '@/hooks/useVisitTracking';

interface AddCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (customer: Customer) => void;
}

const AddCustomerDialog: React.FC<AddCustomerDialogProps> = ({
  open,
  onOpenChange,
  onSuccess,
}) => {
  const { workerId, activeBranch, role } = useAuth();
  const { t } = useLanguage();
  const { sectors, fetchSectors } = useSectors();
  const createDebt = useCreateDebt();
  const { trackVisit } = useTrackVisit();
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [wilaya, setWilaya] = useState(DEFAULT_WILAYA);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [searchAddressQuery, setSearchAddressQuery] = useState('');
  const [locationType, setLocationType] = useState<'store' | 'warehouse' | 'office'>('store');
  const [debtAmount, setDebtAmount] = useState('');
  const [salesRepName, setSalesRepName] = useState('');
  const [salesRepPhone, setSalesRepPhone] = useState('');
  const effectiveBranchId = activeBranch ? activeBranch.id : null;

  useEffect(() => {
    if (open) {
      fetchSectors().catch(() => {});
      setName('');
      setStoreName('');
      setSectorId('');
      setPhone('');
      setAddress('');
      setWilaya(DEFAULT_WILAYA);
      setLatitude(null);
      setLongitude(null);
      setShowMap(false);
      setSearchAddressQuery('');
      setLocationType('store');
      setDebtAmount('');
      setSalesRepName('');
      setSalesRepPhone('');
      // Auto-capture GPS
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setLatitude(position.coords.latitude);
            setLongitude(position.coords.longitude);
          },
          (err) => console.warn('GPS auto-capture failed:', err.message),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      }
    }
  }, [open]);

  const handleLocationChange = (lat: number, lng: number, addressFromMap?: string) => {
    setLatitude(lat);
    setLongitude(lng);
    if (addressFromMap) {
      const parts = addressFromMap.split(',').map(p => p.trim()).filter(Boolean);
      const formattedAddress = parts.join(' - ');
      setAddress(formattedAddress);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error(t('customers.name'));
      return;
    }

    setIsLoading(true);
    try {
      // Debug: log selected sector and payload
      console.debug('AddCustomer: selected sectorId=', sectorId);
      const payload = {
        name: name.trim(),
        store_name: storeName.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        wilaya: wilaya,
        branch_id: effectiveBranchId,
        created_by: workerId,
        latitude: latitude,
        longitude: longitude,
        location_type: locationType,
        sector_id: sectorId && sectorId !== 'none' ? sectorId : null,
        sales_rep_name: salesRepName.trim() || null,
        sales_rep_phone: salesRepPhone.trim() || null,
      };
      console.debug('AddCustomer: payload=', payload);

      const { data, error } = await supabase
        .from('customers')
        .insert(payload)
        .select()
        .single();

      console.debug('AddCustomer: response', { data, error });
      if (error) throw error;

      // Create initial debt if amount > 0
      const debt = parseFloat(debtAmount);
      if (debt > 0 && workerId) {
        await createDebt.mutateAsync({
          customer_id: data.id,
          worker_id: workerId,
          branch_id: effectiveBranchId || undefined,
          total_amount: debt,
          paid_amount: 0,
          notes: 'دين أولي عند إنشاء العميل',
        });
      }

      toast.success(t('customers.add') + ' ✓');

      // Track add customer visit GPS
      trackVisit({ customerId: data.id, operationType: 'add_customer', operationId: data.id });

      onSuccess(data as Customer);
    } catch (error: any) {
      console.error('Error adding customer:', error);
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm mx-auto max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            {t('customers.add_new')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="customer-name">{t('customers.name')} *</Label>
            <Input
              id="customer-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('customers.name')}
              className="text-right"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="store-name">اسم المحل</Label>
            <Input
              id="store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="اسم المحل التجاري"
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label>السكتور</Label>
            <Select value={sectorId || 'none'} onValueChange={(val) => setSectorId(val === 'none' ? '' : val)}>
              <SelectTrigger>
                <SelectValue placeholder="اختر السكتور" />
              </SelectTrigger>
              <SelectContent position="popper" className="bg-popover z-[10050] max-h-60">
                <SelectItem value="none">بدون سكتور</SelectItem>
                {sectors.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer-phone">{t('common.phone')}</Label>
            <Input
              id="customer-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('common.phone')}
              className="text-right"
              dir="ltr"
            />
          </div>

          {/* Sales Representative */}
          <div className="border rounded-lg p-3 space-y-2 bg-muted/20">
            <Label className="flex items-center gap-1 text-sm font-semibold">
              <User className="w-3.5 h-3.5" />
              مسؤول المبيعات
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={salesRepName}
                onChange={(e) => setSalesRepName(e.target.value)}
                placeholder="الاسم"
                className="text-right text-sm"
              />
              <Input
                value={salesRepPhone}
                onChange={(e) => setSalesRepPhone(e.target.value)}
                placeholder="رقم الهاتف"
                className="text-right text-sm"
                dir="ltr"
              />
            </div>
          </div>

          {/* Debt Amount */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5" />
              الدين (دج)
            </Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={debtAmount}
              onChange={(e) => setDebtAmount(e.target.value)}
              placeholder="0"
              className="text-right"
              dir="ltr"
            />
            <p className="text-xs text-muted-foreground">اتركه فارغاً أو 0 إذا لم يكن هناك دين</p>
          </div>

          <div className="space-y-2">
            <Label>{t('customers.wilaya')}</Label>
            <Select value={wilaya} onValueChange={setWilaya}>
              <SelectTrigger>
                <SelectValue placeholder={t('customers.select_wilaya')} />
              </SelectTrigger>
              <SelectContent position="popper" className="bg-popover z-[10050] max-h-60">
                {ALGERIAN_WILAYAS.map((w) => (
                  <SelectItem key={w.code} value={w.name}>
                    {w.code} - {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {role === 'admin' && activeBranch && (
            <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
              <p className="text-sm text-muted-foreground">{t('nav.branches')}</p>
              <p className="font-medium">{activeBranch.name}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="customer-address">{t('common.address')}</Label>
            <Input
              id="customer-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('common.address')}
              className="text-right"
            />
            <p className="text-xs text-muted-foreground">
              💡 افتح الخريطة أدناه للبحث عن هذا العنوان أو تحديد الموقع يدوياً
            </p>
          </div>

          {/* Location Type Selection */}
          <div className="space-y-2">
            <Label>نوع الموقع</Label>
            <div className="flex gap-2">
              <Button type="button" variant={locationType === 'store' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setLocationType('store')}>
                <Store className="w-4 h-4 ml-1" />
                محل
              </Button>
              <Button type="button" variant={locationType === 'warehouse' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setLocationType('warehouse')}>
                <Warehouse className="w-4 h-4 ml-1" />
                مخزن
              </Button>
              <Button type="button" variant={locationType === 'office' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setLocationType('office')}>
                <Building2 className="w-4 h-4 ml-1" />
                مكتب
              </Button>
            </div>
          </div>

          {/* Location Map Section */}
          <Collapsible 
            open={showMap} 
            onOpenChange={(isOpen) => {
              setShowMap(isOpen);
              if (isOpen && address.trim()) {
                setSearchAddressQuery(address.trim());
              }
            }}
          >
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline" className="w-full justify-between border-primary/30 hover:bg-primary/5">
                <span className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>تحديد الموقع على الخريطة (GPS)</span>
                  {latitude && longitude && (
                    <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded">✓</span>
                  )}
                </span>
                {showMap ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              <LazyLocationPicker
                latitude={latitude}
                longitude={longitude}
                onLocationChange={handleLocationChange}
                initialSearchQuery={searchAddressQuery}
                addressToSearch={address}
                defaultWilaya={activeBranch?.wilaya}
              />
            </CollapsibleContent>
          </Collapsible>

          {latitude && longitude && (
            <Button type="button" variant="secondary" className="w-full" onClick={() => window.open(`/nearby-stores?lat=${latitude}&lng=${longitude}`, '_blank')}>
              <Store className="w-4 h-4 ml-2" />
              البحث عن المحلات القريبة من هذا الموقع
            </Button>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('common.add')
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddCustomerDialog;
