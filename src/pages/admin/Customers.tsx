import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Customer, Branch } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Plus, User, Loader2, Trash2, Phone, MapPin, Search, Pencil, Building2, ChevronDown, ChevronUp, Navigation } from 'lucide-react';
import { toast } from 'sonner';
import { ALGERIAN_WILAYAS, DEFAULT_WILAYA } from '@/data/algerianWilayas';

// Lazy load the map component
const LocationPicker = lazy(() => import('@/components/map/LocationPicker'));

const Customers: React.FC = () => {
  const { workerId, activeBranch, role } = useAuth();
  const { t } = useLanguage();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Add/Edit form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [wilaya, setWilaya] = useState(DEFAULT_WILAYA);
  const [branchId, setBranchId] = useState<string>('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Edit state
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  
  // Delete state
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  // Filter customers by activeBranch
  const filteredByBranch = useMemo(() => {
    if (role === 'admin' && activeBranch) {
      return customers.filter(c => c.branch_id === activeBranch.id);
    }
    return customers;
  }, [customers, activeBranch, role]);

  // Then filter by search query
  const filteredCustomers = useMemo(() => {
    if (searchQuery.trim()) {
      return filteredByBranch.filter(c => 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone?.includes(searchQuery) ||
        c.wilaya?.toLowerCase().includes(searchQuery.toLowerCase())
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

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error(t('customers.name'));
      return;
    }

    setIsSaving(true);
    try {
      // Use activeBranch automatically for admins
      const finalBranchId = role === 'admin' && activeBranch ? activeBranch.id : null;
      
      const { error } = await supabase.from('customers').insert({
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        wilaya: wilaya,
        branch_id: finalBranchId,
        created_by: workerId,
        latitude: latitude,
        longitude: longitude,
      });

      if (error) throw error;

      toast.success(t('customers.add') + ' ✓');
      setShowAddDialog(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error('Error adding customer:', error);
      toast.error(error.message);
    } finally {
      setIsSaving(false);
    }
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
          phone: phone.trim() || null,
          address: address.trim() || null,
          wilaya: wilaya,
          branch_id: branchId || null,
          latitude: latitude,
          longitude: longitude,
        })
        .eq('id', editingCustomer.id);

      if (error) throw error;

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
    if (addressFromMap && !address) {
      const parts = addressFromMap.split(',');
      if (parts.length > 2) {
        setAddress(parts.slice(0, 3).join(',').trim());
      } else {
        setAddress(addressFromMap);
      }
    }
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setName(customer.name);
    setPhone(customer.phone || '');
    setAddress(customer.address || '');
    setWilaya(customer.wilaya || DEFAULT_WILAYA);
    setBranchId(customer.branch_id || '');
    setLatitude(customer.latitude);
    setLongitude(customer.longitude);
    setShowMap(false);
    setShowEditDialog(true);
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setAddress('');
    setWilaya(DEFAULT_WILAYA);
    setBranchId('');
    setLatitude(null);
    setLongitude(null);
    setShowMap(false);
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
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">{t('customers.title')}</h2>
        <Dialog open={showAddDialog} onOpenChange={(open) => {
          setShowAddDialog(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="w-4 h-4 ml-2" />
              {t('customers.add')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle>{t('customers.add_new')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddCustomer} className="space-y-4">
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
              <div className="space-y-2">
                <Label>{t('customers.wilaya')}</Label>
                <Select value={wilaya} onValueChange={setWilaya}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('customers.select_wilaya')} />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50 max-h-60">
                    {ALGERIAN_WILAYAS.map((w) => (
                      <SelectItem key={w.code} value={w.name}>
                        {w.code} - {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Show active branch info if admin has selected one */}
              {role === 'admin' && activeBranch && (
                <div className="space-y-2">
                  <Label>{t('nav.branches')}</Label>
                  <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                    <p className="font-medium">{activeBranch.name}</p>
                    <p className="text-sm text-muted-foreground">{activeBranch.wilaya}</p>
                  </div>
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
                  <Suspense fallback={
                    <div className="h-64 flex items-center justify-center bg-muted rounded-lg">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  }>
                    <LocationPicker
                      latitude={latitude}
                      longitude={longitude}
                      onLocationChange={handleLocationChange}
                    />
                  </Suspense>
                </CollapsibleContent>
              </Collapsible>
              
              <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('customers.add')
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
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
                    <p className="font-bold">{customer.name}</p>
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
            <div className="space-y-2">
              <Label>{t('customers.wilaya')}</Label>
              <Select value={wilaya} onValueChange={setWilaya}>
                <SelectTrigger>
                  <SelectValue placeholder={t('customers.select_wilaya')} />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50 max-h-60">
                  {ALGERIAN_WILAYAS.map((w) => (
                    <SelectItem key={w.code} value={w.name}>
                      {w.code} - {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('nav.branches')}</Label>
              <Select value={branchId || 'none'} onValueChange={(val) => setBranchId(val === 'none' ? '' : val)}>
                <SelectTrigger>
                  <SelectValue placeholder={t('branches.select')} />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50 max-h-60">
                  <SelectItem value="none">{t('branches.no_admin')}</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name} - {branch.wilaya}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('common.address')}</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t('common.address')}
                className="text-right"
              />
            </div>
            
            {/* Location Map Section */}
            <Collapsible open={showMap} onOpenChange={setShowMap}>
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-between border-primary/30 hover:bg-primary/5"
                >
                  <span className="flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-primary" />
                    <span>تحديد/تعديل الموقع على الخريطة</span>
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
                <Suspense fallback={
                  <div className="h-64 flex items-center justify-center bg-muted rounded-lg">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                }>
                  <LocationPicker
                    latitude={latitude}
                    longitude={longitude}
                    onLocationChange={handleLocationChange}
                  />
                </Suspense>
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!customerToDelete} onOpenChange={(open) => !open && setCustomerToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('customers.confirm_delete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('customers.delete_message')} "{customerToDelete?.name}"؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex gap-2">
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
    </div>
  );
};

export default Customers;
