import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Customer, Branch } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Plus, User, Loader2, Trash2, Phone, MapPin, Search, Pencil, Building2, ChevronDown, ChevronUp, Navigation, Shield, Tag, UserCircle, Store, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { ALGERIAN_WILAYAS, DEFAULT_WILAYA } from '@/data/algerianWilayas';
import LazyLocationPicker from '@/components/map/LazyLocationPicker';
import AddCustomerDialog from '@/components/promo/AddCustomerDialog';
import LazyCustomersMapView from '@/components/map/LazyCustomersMapView';
import CustomerSpecialPricesDialog from '@/components/customers/CustomerSpecialPricesDialog';
import ManageSectorsDialog from '@/components/customers/ManageSectorsDialog';
import { useSectors } from '@/hooks/useSectors';
import { useCustomerDebtSummary, useCreateDebt, useUpdateDebtPayment } from '@/hooks/useCustomerDebts';

const Customers: React.FC = () => {
  const { workerId, activeBranch, role } = useAuth();
  const { t } = useLanguage();
  const { sectors } = useSectors();
  const createDebt = useCreateDebt();
  const updateDebtPayment = useUpdateDebtPayment();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showSectorsDialog, setShowSectorsDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit form state
  const [name, setName] = useState('');
  const [internalName, setInternalName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [wilaya, setWilaya] = useState(DEFAULT_WILAYA);
  const [branchId, setBranchId] = useState<string>('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTrusted, setIsTrusted] = useState(false);
  const [trustNotes, setTrustNotes] = useState('');
  const [defaultPaymentType, setDefaultPaymentType] = useState<string>('without_invoice');
  const [defaultPriceSubtype, setDefaultPriceSubtype] = useState<string>('gros');
  const [salesRepName, setSalesRepName] = useState('');
  const [salesRepPhone, setSalesRepPhone] = useState('');
  const [debtAmount, setDebtAmount] = useState('');
  // Edit state
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  
  // Delete state
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Special prices dialog
  const [customerForPrices, setCustomerForPrices] = useState<Customer | null>(null);

  const { data: editDebtSummary } = useCustomerDebtSummary(editingCustomer?.id || null);

  // Sync debt amount when summary loads
  useEffect(() => {
    if (editDebtSummary) {
      setDebtAmount(editDebtSummary.totalDebt.toString());
    }
  }, [editDebtSummary]);
  useEffect(() => {
    fetchData();
  }, []);

  // Filter customers by activeBranch
  const filteredByBranch = useMemo(() => {
    if (role === 'admin' && activeBranch) {
      return customers.filter(c => c.branch_id === activeBranch.id || c.branch_id === null);
    }
    return customers;
  }, [customers, activeBranch, role]);

  // Then filter by search query
  const filteredCustomers = useMemo(() => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      return filteredByBranch.filter(c => 
        c.name.toLowerCase().includes(query) ||
        c.internal_name?.toLowerCase().includes(query) ||
        c.phone?.includes(searchQuery) ||
        c.wilaya?.toLowerCase().includes(query)
      );
    }
    return filteredByBranch;
  }, [searchQuery, filteredByBranch]);

  const fetchData = async () => {
    try {
      const [customersRes, branchesRes] = await Promise.all([
        supabase.from('customers').select('*').order('name'),
        supabase.from('branches').select('*').eq('is_active', true).order('name')
      ]);

      if (customersRes.error) throw customersRes.error;
      if (branchesRes.error) throw branchesRes.error;

      setCustomers(customersRes.data || []);
      setBranches(branchesRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(t('common.loading'));
    } finally {
      setIsLoading(false);
    }
  };

  const getBranchName = (branchId: string | null) => {
    if (!branchId) return null;
    return branches.find(b => b.id === branchId)?.name;
  };

  const handleCustomerAdded = (newCustomer: Customer) => {
    setCustomers(prev => [...prev, newCustomer].sort((a, b) => a.name.localeCompare(b.name)));
    setShowAddDialog(false);
  };

  const handleEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingCustomer || !name.trim()) {
      toast.error(t('customers.name'));
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          name: name.trim(),
          internal_name: internalName.trim() || null,
          store_name: storeName.trim() || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          wilaya: wilaya,
          branch_id: branchId && branchId !== 'none' ? branchId : null,
          latitude: latitude,
          longitude: longitude,
          is_trusted: isTrusted,
          trust_notes: trustNotes.trim() || null,
          default_payment_type: defaultPaymentType,
          default_price_subtype: defaultPriceSubtype,
          sector_id: sectorId && sectorId !== 'none' ? sectorId : null,
          sales_rep_name: salesRepName.trim() || null,
          sales_rep_phone: salesRepPhone.trim() || null,
        })
        .eq('id', editingCustomer.id);

      if (error) throw error;

      // Handle debt changes
      const currentDebt = editDebtSummary?.totalDebt || 0;
      const newDebt = parseFloat(debtAmount) || 0;
      const difference = newDebt - currentDebt;

      if (difference > 0 && workerId) {
        try {
          await createDebt.mutateAsync({
            customer_id: editingCustomer.id,
            worker_id: workerId,
            branch_id: activeBranch?.id || editingCustomer.branch_id || undefined,
            total_amount: difference,
            paid_amount: 0,
            notes: 'تعديل دين من بيانات العميل',
          });
          toast.success(`تم إضافة دين بقيمة ${difference} دج`);
        } catch (debtError: any) {
          console.error('Error creating debt:', debtError);
          toast.error('فشل في إنشاء الدين: ' + (debtError.message || ''));
        }
      } else if (difference < 0 && workerId) {
        const absDiff = Math.abs(difference);
        try {
          const { data: activeDebts } = await supabase
            .from('customer_debts')
            .select('id, total_amount, paid_amount, remaining_amount')
            .eq('customer_id', editingCustomer.id)
            .eq('status', 'active')
            .order('created_at', { ascending: true });

          if (activeDebts && activeDebts.length > 0) {
            let remainingPayment = absDiff;
            for (const debt of activeDebts) {
              if (remainingPayment <= 0) break;
              const debtRemaining = Number(debt.remaining_amount) || (Number(debt.total_amount) - Number(debt.paid_amount));
              const payAmount = Math.min(remainingPayment, debtRemaining);
              if (payAmount > 0) {
                await updateDebtPayment.mutateAsync({
                  debtId: debt.id,
                  amount: payAmount,
                  workerId,
                  paymentMethod: 'cash',
                  notes: 'تخفيض دين من بيانات العميل',
                });
                remainingPayment -= payAmount;
              }
            }
            toast.success(`تم تخفيض الدين بقيمة ${absDiff} دج`);
          }
        } catch (debtError: any) {
          console.error('Error updating debt:', debtError);
          toast.error('فشل في تحديث الدين: ' + (debtError.message || ''));
        }
      }

      toast.success(t('common.save') + ' ✓');
      setShowEditDialog(false);
      setEditingCustomer(null);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error('Error updating customer:', error);
      toast.error(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLocationChange = (lat: number, lng: number, addressFromMap?: string) => {
    setLatitude(lat);
    setLongitude(lng);
    if (addressFromMap) {
      // Format address with dashes: حي الاستقلال - ماماش - مستغانم
      const parts = addressFromMap.split(',').map(p => p.trim()).filter(Boolean);
      const formattedAddress = parts.join(' - ');
      setAddress(formattedAddress);
    }
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setName(customer.name);
    setInternalName(customer.internal_name || '');
    setStoreName(customer.store_name || '');
    setSectorId(customer.sector_id || '');
    setPhone(customer.phone || '');
    setAddress(customer.address || '');
    setWilaya(customer.wilaya || DEFAULT_WILAYA);
    setBranchId(customer.branch_id || '');
    setLatitude(customer.latitude);
    setLongitude(customer.longitude);
    setIsTrusted(customer.is_trusted || false);
    setTrustNotes(customer.trust_notes || '');
    setDefaultPaymentType(customer.default_payment_type || 'without_invoice');
    setDefaultPriceSubtype(customer.default_price_subtype || 'gros');
    setSalesRepName(customer.sales_rep_name || '');
    setSalesRepPhone(customer.sales_rep_phone || '');
    setDebtAmount('0');
    setShowMap(false);
    setShowEditDialog(true);
  };

  const resetForm = () => {
    setName('');
    setInternalName('');
    setStoreName('');
    setSectorId('');
    setPhone('');
    setAddress('');
    setWilaya(DEFAULT_WILAYA);
    setBranchId('');
    setLatitude(null);
    setLongitude(null);
    setShowMap(false);
    setIsTrusted(false);
    setTrustNotes('');
    setDefaultPaymentType('without_invoice');
    setDefaultPriceSubtype('gros');
    setSalesRepName('');
    setSalesRepPhone('');
    setDebtAmount('');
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

      toast.success(t('common.delete') + ' ✓');
      setCustomerToDelete(null);
      fetchData();
    } catch (error: any) {
      console.error('Error deleting customer:', error);
      toast.error(error.message);
    } finally {
      setIsDeleting(false);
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
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{t('customers.title')}</h2>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setShowSectorsDialog(true)}>
            <MapPin className="w-4 h-4 ml-1" />
            السكتورات
          </Button>
          <Button size="sm" onClick={() => setShowAddDialog(true)}>
            <Plus className="w-4 h-4 ml-2" />
            {t('customers.add')}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <Card className="bg-secondary text-secondary-foreground">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
            <User className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('customers.total')}</p>
            <p className="text-xl font-bold">{filteredByBranch.length}</p>
          </div>
        </CardContent>
      </Card>

      {/* Customers Map */}
      <LazyCustomersMapView 
        customers={filteredByBranch}
        onCustomerClick={(customer) => openEditDialog(customer)}
        branchWilaya={activeBranch?.wilaya}
      />

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('customers.search')}
          className="pr-10 text-right"
        />
      </div>

      {/* Customers List */}
      <div className="space-y-3">
        {filteredCustomers.map((customer) => (
          <Card key={customer.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mt-1">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold">{customer.name}</p>
                      {customer.internal_name && (
                        <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                          <UserCircle className="w-3 h-3 ml-1" />
                          {customer.internal_name}
                        </Badge>
                      )}
                      {customer.is_trusted && (
                        <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs">
                          <Shield className="w-3 h-3 ml-1" />
                          {t('customers.trusted')}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-xs">
                        {customer.default_payment_type === 'with_invoice' ? 'فاتورة 1' : 
                          customer.default_price_subtype === 'super_gros' ? 'سوبر غرو' :
                          customer.default_price_subtype === 'retail' ? 'تجزئة' : 'غرو'
                        }
                      </Badge>
                    </div>
                    {customer.phone && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                        <Phone className="w-3 h-3" />
                        <span dir="ltr">{customer.phone}</span>
                      </div>
                    )}
                    {customer.wilaya && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        <span>{customer.wilaya}</span>
                      </div>
                    )}
                    {customer.branch_id && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Building2 className="w-3 h-3" />
                        <span>{getBranchName(customer.branch_id)}</span>
                      </div>
                    )}
                    {customer.address && (
                      <p className="text-xs text-muted-foreground mt-1">{customer.address}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                    onClick={() => setCustomerForPrices(customer)}
                    title={t('customers.special_prices')}
                  >
                    <Tag className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                    onClick={() => openEditDialog(customer)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setCustomerToDelete(customer)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredCustomers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <User className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{searchQuery ? t('customers.no_results') : t('customers.no_customers')}</p>
          </div>
        )}
      </div>

      {/* Add Customer Dialog - Using unified component */}
      <AddCustomerDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={handleCustomerAdded}
      />

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={(open) => {
        setShowEditDialog(open);
        if (!open) {
          setEditingCustomer(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle>{t('customers.edit')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditCustomer} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('customers.name')} *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('customers.name')}
                className="text-right"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Store className="w-4 h-4 text-primary" />
                اسم المحل
              </Label>
              <Input
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="اسم المحل التجاري"
                className="text-right"
              />
            </div>
            {sectors.length > 0 && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  السكتور
                </Label>
                <Select value={sectorId} onValueChange={setSectorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر السكتور" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون سكتور</SelectItem>
                    {sectors.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <UserCircle className="w-4 h-4 text-primary" />
                الاسم الداخلي (للفريق فقط)
              </Label>
              <Input
                value={internalName}
                onChange={(e) => setInternalName(e.target.value)}
                placeholder="اسم مختصر أو لقب داخلي..."
                className="text-right"
              />
              <p className="text-xs text-muted-foreground">هذا الاسم يظهر لفريق العمل فقط ولا يراه التاجر</p>
            </div>
            <div className="space-y-2">
              <Label>{t('common.phone')}</Label>
              <Input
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

            {/* Debt */}
            <div className="border rounded-lg p-3 bg-muted/20 space-y-2">
              <Label className="flex items-center gap-1 text-sm font-semibold">
                <CreditCard className="w-3.5 h-3.5" />
                الدين (دج)
              </Label>
              <Input
                type="number"
                min="0"
                value={debtAmount}
                onChange={(e) => setDebtAmount(e.target.value)}
                placeholder="0"
                className="text-right"
                dir="ltr"
              />
              {editDebtSummary && editDebtSummary.count > 0 && (
                <p className="text-xs text-muted-foreground">{editDebtSummary.count} سند(ات) نشطة</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>{t('customers.wilaya')}</Label>
              <Select value={wilaya} onValueChange={setWilaya}>
                <SelectTrigger>
                  <SelectValue placeholder={t('customers.select_wilaya')} />
                </SelectTrigger>
                 <SelectContent className="max-h-60">
                  {ALGERIAN_WILAYAS.map((w) => (
                    <SelectItem key={w.code} value={w.name}>
                      {w.code} - {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {role === 'admin' && (
              <div className="space-y-2">
                <Label>{t('nav.branches')}</Label>
                <Select value={branchId} onValueChange={setBranchId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('branches.select_branch')} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    <SelectItem value="none">بدون فرع</SelectItem>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>{t('common.address')}</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t('common.address')}
                className="text-right"
              />
            </div>
            
            {/* Trust Badge Section */}
            <div className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  <Label htmlFor="trust-switch">عميل موثوق (البيع بالدين)</Label>
                </div>
                <Switch
                  id="trust-switch"
                  checked={isTrusted}
                  onCheckedChange={setIsTrusted}
                />
              </div>
              {isTrusted && (
                <Input
                  value={trustNotes}
                  onChange={(e) => setTrustNotes(e.target.value)}
                  placeholder="ملاحظات حول حالة الثقة (اختياري)"
                  className="text-right"
                />
              )}
            </div>

            {/* Pricing Preferences Section */}
            <div className="border rounded-lg p-4 space-y-3">
              <Label className="font-semibold flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" />
                تفضيلات التسعير
              </Label>
              <div className="space-y-2">
                <Label className="text-sm">نوع الشراء الافتراضي</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={defaultPaymentType === 'with_invoice' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setDefaultPaymentType('with_invoice')}
                  >
                    فاتورة 1
                  </Button>
                  <Button
                    type="button"
                    variant={defaultPaymentType === 'without_invoice' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setDefaultPaymentType('without_invoice')}
                  >
                    فاتورة 2
                  </Button>
                </div>
              </div>
              {defaultPaymentType === 'without_invoice' && (
                <div className="space-y-2">
                  <Label className="text-sm">تسعير فاتورة 2</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      type="button"
                      variant={defaultPriceSubtype === 'super_gros' ? 'default' : 'outline'}
                      size="sm"
                      className="text-xs"
                      onClick={() => setDefaultPriceSubtype('super_gros')}
                    >
                      سوبر غرو
                    </Button>
                    <Button
                      type="button"
                      variant={defaultPriceSubtype === 'gros' ? 'default' : 'outline'}
                      size="sm"
                      className="text-xs"
                      onClick={() => setDefaultPriceSubtype('gros')}
                    >
                      غرو
                    </Button>
                    <Button
                      type="button"
                      variant={defaultPriceSubtype === 'retail' ? 'default' : 'outline'}
                      size="sm"
                      className="text-xs"
                      onClick={() => setDefaultPriceSubtype('retail')}
                    >
                      تجزئة
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Location Map Section - GPS Feature */}
            <Collapsible open={showMap} onOpenChange={setShowMap}>
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-between border-primary/30 hover:bg-primary/5"
                >
                  <span className="flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-primary" />
                    <span>تحديد الموقع على الخريطة (GPS)</span>
                    {latitude && longitude && (
                      <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded">✓</span>
                    )}
                  </span>
                  {showMap ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-3">
                <LazyLocationPicker
                  latitude={latitude}
                  longitude={longitude}
                  onLocationChange={handleLocationChange}
                />
              </CollapsibleContent>
            </Collapsible>
            
            <Button type="submit" className="w-full" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('common.save')
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!customerToDelete} onOpenChange={() => setCustomerToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('common.confirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('customers.delete_confirm')} "{customerToDelete?.name}"؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCustomer}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('common.delete')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Special Prices Dialog */}
      <CustomerSpecialPricesDialog
        open={!!customerForPrices}
        onOpenChange={(open) => !open && setCustomerForPrices(null)}
        customer={customerForPrices}
      />

      {/* Manage Sectors Dialog */}
      <ManageSectorsDialog
        open={showSectorsDialog}
        onOpenChange={setShowSectorsDialog}
      />
    </div>
  );
};

export default Customers;
