import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { MapPin, Plus, Pencil, Trash2, Loader2, Save, X, UserCheck, Truck, Calendar, Layers, ChevronDown, ChevronRight } from 'lucide-react';
import { useSectors } from '@/hooks/useSectors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Sector } from '@/types/database';

interface SectorGroup {
  id: string;
  name: string;
  branch_id: string | null;
  delivery_worker_id: string | null;
  created_by: string | null;
  created_at: string;
}

interface ManageSectorsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DAYS = [
  { value: 'saturday', label: 'السبت' },
  { value: 'sunday', label: 'الأحد' },
  { value: 'monday', label: 'الاثنين' },
  { value: 'tuesday', label: 'الثلاثاء' },
  { value: 'wednesday', label: 'الأربعاء' },
  { value: 'thursday', label: 'الخميس' },
];

const ManageSectorsDialog: React.FC<ManageSectorsDialogProps> = ({ open, onOpenChange }) => {
  const { workerId, activeBranch } = useAuth();
  const { sectors, isLoading, createSector, updateSector, deleteSector } = useSectors();
  const [workers, setWorkers] = useState<{ id: string; full_name: string }[]>([]);
  const [groups, setGroups] = useState<SectorGroup[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);

  // Sector form state
  const [showForm, setShowForm] = useState(false);
  const [editingSector, setEditingSector] = useState<Sector | null>(null);
  const [sectorToDelete, setSectorToDelete] = useState<Sector | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // Sector form fields
  const [name, setName] = useState('');
  const [sectorType, setSectorType] = useState<'cash_van' | 'pre_order'>('cash_van');
  const [visitDaySales, setVisitDaySales] = useState('');
  const [visitDayDelivery, setVisitDayDelivery] = useState('');
  const [salesWorkerId, setSalesWorkerId] = useState('');
  const [deliveryWorkerId, setDeliveryWorkerId] = useState('');
  const [groupId, setGroupId] = useState('');

  // Group form state
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [editingGroup, setEditingGroup] = useState<SectorGroup | null>(null);
  const [groupToDelete, setGroupToDelete] = useState<SectorGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDeliveryWorkerId, setGroupDeliveryWorkerId] = useState('');
  const [isSavingGroup, setIsSavingGroup] = useState(false);

  useEffect(() => {
    if (open) {
      fetchWorkers();
      fetchGroups();
    }
  }, [open, activeBranch]);

  const fetchWorkers = async () => {
    let query = supabase.from('workers_safe').select('id, full_name').eq('is_active', true);
    if (activeBranch) query = query.eq('branch_id', activeBranch.id);
    const { data } = await query;
    setWorkers((data || []).map(w => ({ id: w.id!, full_name: w.full_name! })));
  };

  const fetchGroups = async () => {
    setIsLoadingGroups(true);
    try {
      let query = (supabase as any).from('sector_groups').select('*').order('name');
      if (activeBranch) query = query.eq('branch_id', activeBranch.id);
      const { data, error } = await query;
      // Silently ignore if table doesn't exist yet (needs migration)
      if (error) {
        if (error.code === '42P01' || error.message?.includes('schema cache') || error.message?.includes('sector_groups')) {
          setGroups([]);
          return;
        }
        console.error('Error fetching sector groups:', error);
        return;
      }
      if (data) {
        setGroups(data);
        setExpandedGroups(new Set(data.map((g: SectorGroup) => g.id)));
      }
    } catch (e) {
      console.error('Error fetching sector groups:', e);
      setGroups([]);
    } finally {
      setIsLoadingGroups(false);
    }
  };

  // ─── Sector form ───────────────────────────────────────────────────────────

  const resetForm = () => {
    setName('');
    setSectorType('cash_van');
    setVisitDaySales('');
    setVisitDayDelivery('');
    setSalesWorkerId('');
    setDeliveryWorkerId('');
    setGroupId('');
    setEditingSector(null);
    setShowForm(false);
  };

  const openEditForm = (sector: Sector & { sector_type?: string; group_id?: string }) => {
    setEditingSector(sector);
    setName(sector.name);
    setSectorType((sector.sector_type as 'cash_van' | 'pre_order') || 'cash_van');
    setVisitDaySales(sector.visit_day_sales || '');
    setVisitDayDelivery(sector.visit_day_delivery || '');
    setSalesWorkerId(sector.sales_worker_id || '');
    setDeliveryWorkerId(sector.delivery_worker_id || '');
    setGroupId(sector.group_id || '');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('الرجاء إدخال اسم السكتور');
      return;
    }
    setIsSaving(true);
    try {
      const sectorData: any = {
        name: name.trim(),
        branch_id: activeBranch?.id || null,
        sector_type: sectorType,
        visit_day_delivery: visitDayDelivery && visitDayDelivery !== 'none' ? visitDayDelivery : null,
        delivery_worker_id: deliveryWorkerId && deliveryWorkerId !== 'none' ? deliveryWorkerId : null,
        visit_day_sales: sectorType === 'pre_order' && visitDaySales && visitDaySales !== 'none' ? visitDaySales : null,
        sales_worker_id: sectorType === 'pre_order' && salesWorkerId && salesWorkerId !== 'none' ? salesWorkerId : null,
        group_id: groupId && groupId !== 'none' ? groupId : null,
        created_by: workerId,
      };

      if (editingSector) {
        await updateSector(editingSector.id, sectorData);
        toast.success('تم تحديث السكتور بنجاح');
      } else {
        await createSector(sectorData);
        toast.success('تم إنشاء السكتور بنجاح');
      }
      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'حدث خطأ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!sectorToDelete) return;
    try {
      await deleteSector(sectorToDelete.id);
      toast.success('تم حذف السكتور');
      setSectorToDelete(null);
    } catch (error: any) {
      toast.error(error.message || 'فشل الحذف');
    }
  };

  // ─── Group form ────────────────────────────────────────────────────────────

  const resetGroupForm = () => {
    setGroupName('');
    setGroupDeliveryWorkerId('');
    setEditingGroup(null);
    setShowGroupForm(false);
  };

  const openEditGroupForm = (group: SectorGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupDeliveryWorkerId(group.delivery_worker_id || '');
    setShowGroupForm(true);
  };

  const handleSaveGroup = async () => {
    if (!groupName.trim()) {
      toast.error('الرجاء إدخال اسم المجموعة');
      return;
    }
    setIsSavingGroup(true);
    try {
      const groupData = {
        name: groupName.trim(),
        branch_id: activeBranch?.id || null,
        delivery_worker_id: groupDeliveryWorkerId && groupDeliveryWorkerId !== 'none' ? groupDeliveryWorkerId : null,
        created_by: workerId,
      };

      if (editingGroup) {
        const { error } = await (supabase as any).from('sector_groups').update(groupData).eq('id', editingGroup.id);
        if (error) {
          if (error.message?.includes('schema cache') || error.message?.includes('sector_groups')) {
            toast.error('يرجى تشغيل SQL الخاص بإنشاء جدول المجموعات أولاً');
            return;
          }
          throw error;
        }
        toast.success('تم تحديث المجموعة');
      } else {
        const { error } = await (supabase as any).from('sector_groups').insert(groupData);
        if (error) {
          if (error.message?.includes('schema cache') || error.message?.includes('sector_groups')) {
            toast.error('يرجى تشغيل SQL الخاص بإنشاء جدول المجموعات أولاً');
            return;
          }
          throw error;
        }
        toast.success('تم إنشاء المجموعة');
      }
      await fetchGroups();
      resetGroupForm();
    } catch (error: any) {
      toast.error(error.message || 'حدث خطأ');
    } finally {
      setIsSavingGroup(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!groupToDelete) return;
    try {
      await (supabase as any).from('sectors').update({ group_id: null }).eq('group_id', groupToDelete.id);
      const { error } = await (supabase as any).from('sector_groups').delete().eq('id', groupToDelete.id);
      if (error) throw error;
      toast.success('تم حذف المجموعة');
      setGroupToDelete(null);
      await fetchGroups();
    } catch (error: any) {
      toast.error(error.message || 'فشل الحذف');
    }
  };

  // ─── Helpers ───────────────────────────────────────────────────────────────

  const getWorkerName = (id: string | null) => workers.find(w => w.id === id)?.full_name ?? null;
  const getDayLabel = (day: string | null) => DAYS.find(d => d.value === day)?.label ?? null;
  const toggleGroup = (id: string) => setExpandedGroups(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const ungroupedSectors = sectors.filter((s: any) => !s.group_id);
  const sectorsByGroup = (groupId: string) => sectors.filter((s: any) => s.group_id === groupId);

  // ─── Sector card ───────────────────────────────────────────────────────────
  const SectorCard = ({ sector }: { sector: Sector & { sector_type?: string; group_id?: string } }) => (
    <Card className="border-l-2 border-l-primary/40">
      <CardContent className="p-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-bold text-sm">{sector.name}</p>
              <Badge variant={sector.sector_type === 'pre_order' ? 'default' : 'secondary'} className="text-[10px] px-1.5">
                {sector.sector_type === 'pre_order' ? 'بريفونت' : 'كاش فان'}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {getDayLabel(sector.visit_day_delivery) && (
                <Badge variant="outline" className="text-[10px] px-1.5">
                  <Truck className="w-2.5 h-2.5 ml-0.5" />
                  توصيل: {getDayLabel(sector.visit_day_delivery)}
                </Badge>
              )}
              {getDayLabel(sector.visit_day_sales) && (
                <Badge variant="outline" className="text-[10px] px-1.5">
                  <Calendar className="w-2.5 h-2.5 ml-0.5" />
                  طلبات: {getDayLabel(sector.visit_day_sales)}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {getWorkerName(sector.delivery_worker_id) && (
                <Badge variant="secondary" className="text-[10px] px-1.5">
                  <Truck className="w-2.5 h-2.5 ml-0.5" />
                  {getWorkerName(sector.delivery_worker_id)}
                </Badge>
              )}
              {getWorkerName(sector.sales_worker_id) && (
                <Badge variant="secondary" className="text-[10px] px-1.5">
                  <UserCheck className="w-2.5 h-2.5 ml-0.5" />
                  {getWorkerName(sector.sales_worker_id)}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditForm(sector as any)}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setSectorToDelete(sector)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { resetForm(); resetGroupForm(); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              إدارة السكتورات
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="sectors">
            <TabsList className="w-full">
              <TabsTrigger value="sectors" className="flex-1">السكتورات</TabsTrigger>
              <TabsTrigger value="groups" className="flex-1">
                <Layers className="w-3.5 h-3.5 ml-1" />
                المجموعات
              </TabsTrigger>
            </TabsList>

            {/* ── SECTORS TAB ─────────────────────────────────────────────── */}
            <TabsContent value="sectors" className="space-y-3 mt-3">

              {/* Add/Edit Sector Form */}
              {showForm ? (
                <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">{editingSector ? 'تعديل السكتور' : 'سكتور جديد'}</Label>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={resetForm}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">اسم السكتور *</Label>
                    <Input value={name} onChange={e => setName(e.target.value)} placeholder="مثال: سكتور الشرق" className="text-right" autoFocus />
                  </div>

                  {/* Sector type switch */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-background border">
                    <div>
                      <p className="text-sm font-medium">{sectorType === 'cash_van' ? '🚚 كاش فان' : '📋 بريفونت'}</p>
                      <p className="text-xs text-muted-foreground">
                        {sectorType === 'cash_van' ? 'مندوب توصيل فقط' : 'مندوب توصيل + مندوب مبيعات'}
                      </p>
                    </div>
                    <Switch
                      checked={sectorType === 'pre_order'}
                      onCheckedChange={(v) => setSectorType(v ? 'pre_order' : 'cash_van')}
                    />
                  </div>

                  {/* Group */}
                  {groups.length > 0 && (
                    <div className="space-y-1.5">
                      <Label className="text-xs flex items-center gap-1"><Layers className="w-3 h-3" /> المجموعة</Label>
                      <Select value={groupId} onValueChange={setGroupId}>
                        <SelectTrigger className="text-xs h-9"><SelectValue placeholder="بدون مجموعة" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">بدون مجموعة</SelectItem>
                          {groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Delivery fields — always shown */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs flex items-center gap-1"><Calendar className="w-3 h-3" /> يوم التوصيل</Label>
                      <Select value={visitDayDelivery} onValueChange={setVisitDayDelivery}>
                        <SelectTrigger className="text-xs h-9"><SelectValue placeholder="اختر اليوم" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">بدون</SelectItem>
                          {DAYS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs flex items-center gap-1"><Truck className="w-3 h-3" /> مندوب التوصيل</Label>
                      <Select value={deliveryWorkerId} onValueChange={setDeliveryWorkerId}>
                        <SelectTrigger className="text-xs h-9"><SelectValue placeholder="اختر المندوب" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">بدون</SelectItem>
                          {workers.map(w => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Pre-order extra fields */}
                  {sectorType === 'pre_order' && (
                    <div className="grid grid-cols-2 gap-3 border-t pt-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs flex items-center gap-1"><Calendar className="w-3 h-3" /> يوم زيارة الطلبات</Label>
                        <Select value={visitDaySales} onValueChange={setVisitDaySales}>
                          <SelectTrigger className="text-xs h-9"><SelectValue placeholder="اختر اليوم" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">بدون</SelectItem>
                            {DAYS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs flex items-center gap-1"><UserCheck className="w-3 h-3" /> مندوب المبيعات</Label>
                        <Select value={salesWorkerId} onValueChange={setSalesWorkerId}>
                          <SelectTrigger className="text-xs h-9"><SelectValue placeholder="اختر المندوب" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">بدون</SelectItem>
                            {workers.map(w => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  <Button className="w-full" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Save className="w-4 h-4 ml-2" />}
                    {editingSector ? 'حفظ التعديلات' : 'إضافة السكتور'}
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full border-dashed" onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة سكتور جديد
                </Button>
              )}

              {/* Sectors List grouped */}
              <div className="space-y-3 mt-2">
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : sectors.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MapPin className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد سكتورات بعد</p>
                  </div>
                ) : (
                  <>
                    {/* Grouped sectors */}
                    {groups.map(group => {
                      const groupSectors = sectorsByGroup(group.id);
                      if (groupSectors.length === 0) return null;
                      const isExpanded = expandedGroups.has(group.id);
                      return (
                        <div key={group.id} className="border rounded-lg overflow-hidden">
                          <button
                            className="w-full flex items-center justify-between p-3 bg-muted/50 hover:bg-muted transition-colors text-right"
                            onClick={() => toggleGroup(group.id)}
                          >
                            <div className="flex items-center gap-2">
                              <Layers className="w-4 h-4 text-primary" />
                              <span className="font-semibold text-sm">{group.name}</span>
                              <Badge variant="outline" className="text-[10px]">{groupSectors.length}</Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              {getWorkerName(group.delivery_worker_id) && (
                                <Badge variant="secondary" className="text-[10px] px-1.5">
                                  <Truck className="w-2.5 h-2.5 ml-0.5" />
                                  {getWorkerName(group.delivery_worker_id)}
                                </Badge>
                              )}
                              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </div>
                          </button>
                          {isExpanded && (
                            <div className="p-2 space-y-2">
                              {groupSectors.map((sector: any) => <SectorCard key={sector.id} sector={sector} />)}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Ungrouped sectors */}
                    {ungroupedSectors.length > 0 && (
                      <div className="space-y-2">
                        {groups.length > 0 && (
                          <p className="text-xs text-muted-foreground px-1">بدون مجموعة</p>
                        )}
                        {ungroupedSectors.map((sector: any) => <SectorCard key={sector.id} sector={sector} />)}
                      </div>
                    )}
                  </>
                )}
              </div>
            </TabsContent>

            {/* ── GROUPS TAB ──────────────────────────────────────────────── */}
            <TabsContent value="groups" className="space-y-3 mt-3">

              {/* Add/Edit Group Form */}
              {showGroupForm ? (
                <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">{editingGroup ? 'تعديل المجموعة' : 'مجموعة جديدة'}</Label>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={resetGroupForm}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">اسم المجموعة *</Label>
                    <Input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="مثال: منطقة الشمال" className="text-right" autoFocus />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs flex items-center gap-1"><Truck className="w-3 h-3" /> مندوب التوصيل للمجموعة</Label>
                    <Select value={groupDeliveryWorkerId} onValueChange={setGroupDeliveryWorkerId}>
                      <SelectTrigger className="text-xs h-9"><SelectValue placeholder="اختر المندوب" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون</SelectItem>
                        {workers.map(w => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button className="w-full" onClick={handleSaveGroup} disabled={isSavingGroup}>
                    {isSavingGroup ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Save className="w-4 h-4 ml-2" />}
                    {editingGroup ? 'حفظ التعديلات' : 'إنشاء المجموعة'}
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full border-dashed" onClick={() => setShowGroupForm(true)}>
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة مجموعة جديدة
                </Button>
              )}

              {/* Groups List */}
              <div className="space-y-2 mt-2">
                {isLoadingGroups ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : groups.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Layers className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد مجموعات بعد</p>
                    <p className="text-xs mt-1">يمكنك تجميع السكتورات في مناطق جغرافية</p>
                  </div>
                ) : (
                  groups.map(group => (
                    <Card key={group.id}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <Layers className="w-4 h-4 text-primary" />
                              <p className="font-bold text-sm">{group.name}</p>
                              <Badge variant="outline" className="text-[10px]">
                                {sectorsByGroup(group.id).length} سكتور
                              </Badge>
                            </div>
                            {getWorkerName(group.delivery_worker_id) && (
                              <Badge variant="secondary" className="text-[10px] px-1.5">
                                <Truck className="w-2.5 h-2.5 ml-0.5" />
                                {getWorkerName(group.delivery_worker_id)}
                              </Badge>
                            )}
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditGroupForm(group)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setGroupToDelete(group)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Delete Sector Confirmation */}
      <AlertDialog open={!!sectorToDelete} onOpenChange={() => setSectorToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل تريد حذف السكتور "{sectorToDelete?.name}"؟ سيتم إلغاء ربط العملاء المرتبطين به.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Group Confirmation */}
      <AlertDialog open={!!groupToDelete} onOpenChange={() => setGroupToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف المجموعة</AlertDialogTitle>
            <AlertDialogDescription>
              هل تريد حذف المجموعة "{groupToDelete?.name}"؟ ستُفك رابط السكتورات منها ولن تُحذف.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteGroup} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف المجموعة
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ManageSectorsDialog;
