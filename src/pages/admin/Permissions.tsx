import React, { useState } from 'react';
import { Plus, Shield, Trash2, Edit, Save, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import {
  usePermissions,
  useRolesWithPermissions,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
  useUpdateRolePermissions,
} from '@/hooks/usePermissions';
import { Permission, PERMISSION_CATEGORIES, RESOURCE_NAMES, PermissionCategory } from '@/types/permissions';
import { Loader2 } from 'lucide-react';

const Permissions: React.FC = () => {
  const { toast } = useToast();
  const { data: permissions, isLoading: permissionsLoading } = usePermissions();
  const { data: roles, isLoading: rolesLoading } = useRolesWithPermissions();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();
  const updateRolePermissions = useUpdateRolePermissions();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [deleteRoleId, setDeleteRoleId] = useState<string | null>(null);
  const [newRole, setNewRole] = useState({ code: '', name_ar: '', description_ar: '' });
  const [expandedRoles, setExpandedRoles] = useState<Set<string>>(new Set());
  const [rolePermissions, setRolePermissions] = useState<Record<string, Set<string>>>({});

  // Initialize role permissions from data
  React.useEffect(() => {
    if (roles) {
      const initialPermissions: Record<string, Set<string>> = {};
      roles.forEach(role => {
        initialPermissions[role.id] = new Set(role.permissions.map(p => p.id));
      });
      setRolePermissions(initialPermissions);
    }
  }, [roles]);

  const groupedPermissions = React.useMemo<Record<PermissionCategory, Record<string, Permission[]>>>(() => {
    const grouped: Record<PermissionCategory, Record<string, Permission[]>> = {
      page_access: {},
      crud: {},
      data_scope: {},
    };
    
    if (!permissions) return grouped;

    permissions.forEach(permission => {
      const category = permission.category as PermissionCategory;
      const resource = permission.resource || 'other';
      
      if (!grouped[category][resource]) {
        grouped[category][resource] = [];
      }
      grouped[category][resource].push(permission);
    });

    return grouped;
  }, [permissions]);

  const toggleRole = (roleId: string) => {
    setExpandedRoles(prev => {
      const next = new Set(prev);
      if (next.has(roleId)) {
        next.delete(roleId);
      } else {
        next.add(roleId);
      }
      return next;
    });
  };

  const togglePermission = (roleId: string, permissionId: string) => {
    setRolePermissions(prev => {
      const rolePerms = new Set(prev[roleId] || []);
      if (rolePerms.has(permissionId)) {
        rolePerms.delete(permissionId);
      } else {
        rolePerms.add(permissionId);
      }
      return { ...prev, [roleId]: rolePerms };
    });
  };

  const handleCreateRole = async () => {
    if (!newRole.code || !newRole.name_ar) {
      toast({ title: 'يرجى ملء جميع الحقول المطلوبة', variant: 'destructive' });
      return;
    }

    try {
      await createRole.mutateAsync(newRole);
      toast({ title: 'تم إنشاء الدور بنجاح' });
      setIsAddDialogOpen(false);
      setNewRole({ code: '', name_ar: '', description_ar: '' });
    } catch (error: any) {
      toast({ title: 'فشل في إنشاء الدور', description: error.message, variant: 'destructive' });
    }
  };

  const handleSavePermissions = async (roleId: string) => {
    try {
      const permissionIds = Array.from(rolePermissions[roleId] || []);
      await updateRolePermissions.mutateAsync({ roleId, permissionIds });
      toast({ title: 'تم حفظ الصلاحيات بنجاح' });
    } catch (error: any) {
      toast({ title: 'فشل في حفظ الصلاحيات', description: error.message, variant: 'destructive' });
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteRoleId) return;

    try {
      await deleteRole.mutateAsync(deleteRoleId);
      toast({ title: 'تم حذف الدور بنجاح' });
      setDeleteRoleId(null);
    } catch (error: any) {
      toast({ title: 'فشل في حذف الدور', description: error.message, variant: 'destructive' });
    }
  };

  if (permissionsLoading || rolesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">إدارة الصلاحيات</h1>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              إضافة دور جديد
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إضافة دور جديد</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium">الكود (بالإنجليزية)</label>
                <Input
                  value={newRole.code}
                  onChange={(e) => setNewRole(prev => ({ ...prev, code: e.target.value.toLowerCase().replace(/\s/g, '_') }))}
                  placeholder="مثال: quality_inspector"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-sm font-medium">الاسم بالعربية</label>
                <Input
                  value={newRole.name_ar}
                  onChange={(e) => setNewRole(prev => ({ ...prev, name_ar: e.target.value }))}
                  placeholder="مثال: مراقب الجودة"
                />
              </div>
              <div>
                <label className="text-sm font-medium">الوصف (اختياري)</label>
                <Input
                  value={newRole.description_ar}
                  onChange={(e) => setNewRole(prev => ({ ...prev, description_ar: e.target.value }))}
                  placeholder="وصف مختصر للدور"
                />
              </div>
              <Button onClick={handleCreateRole} className="w-full" disabled={createRole.isPending}>
                {createRole.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'إنشاء الدور'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Roles List */}
      <div className="space-y-4">
        {roles?.map(role => (
          <Card key={role.id} className="overflow-hidden">
            <Collapsible open={expandedRoles.has(role.id)} onOpenChange={() => toggleRole(role.id)}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        {expandedRoles.has(role.id) ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">{role.name_ar}</CardTitle>
                        {role.is_system && (
                          <Badge variant="secondary" className="text-xs">نظامي</Badge>
                        )}
                      </div>
                      {role.description_ar && (
                        <p className="text-sm text-muted-foreground mt-1">{role.description_ar}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {role.permissions.length} صلاحية
                    </Badge>
                    {!role.is_system && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteRoleId(role.id);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CollapsibleContent>
                <CardContent className="pt-0">
                  <div className="space-y-6">
                    {/* Page Access Permissions */}
                    {groupedPermissions.page_access && Object.keys(groupedPermissions.page_access).length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3 text-primary">{PERMISSION_CATEGORIES.page_access}</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                          {Object.entries(groupedPermissions.page_access).flatMap(([_, perms]) =>
                            perms.map(perm => (
                              <label
                                key={perm.id}
                                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors"
                              >
                                <Checkbox
                                  checked={rolePermissions[role.id]?.has(perm.id) || false}
                                  onCheckedChange={() => togglePermission(role.id, perm.id)}
                                />
                                <span className="text-sm">{perm.name_ar}</span>
                              </label>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {/* CRUD Permissions */}
                    {groupedPermissions.crud && Object.keys(groupedPermissions.crud).length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3 text-primary">{PERMISSION_CATEGORIES.crud}</h3>
                        <div className="space-y-4">
                          {Object.entries(groupedPermissions.crud).map(([resource, perms]) => (
                            <div key={resource} className="p-3 rounded-lg bg-muted/30">
                              <h4 className="font-medium mb-2 text-sm">{RESOURCE_NAMES[resource] || resource}</h4>
                              <div className="flex flex-wrap gap-3">
                                {perms.map(perm => (
                                  <label
                                    key={perm.id}
                                    className="flex items-center gap-2 p-2 rounded-lg border bg-background cursor-pointer hover:bg-muted/50 transition-colors"
                                  >
                                    <Checkbox
                                      checked={rolePermissions[role.id]?.has(perm.id) || false}
                                      onCheckedChange={() => togglePermission(role.id, perm.id)}
                                    />
                                    <span className="text-sm">{perm.name_ar}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Data Scope Permissions */}
                    {groupedPermissions.data_scope && Object.keys(groupedPermissions.data_scope).length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3 text-primary">{PERMISSION_CATEGORIES.data_scope}</h3>
                        <div className="flex flex-wrap gap-3">
                          {Object.entries(groupedPermissions.data_scope).flatMap(([_, perms]) =>
                            perms.map(perm => (
                              <label
                                key={perm.id}
                                className="flex items-center gap-2 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors"
                              >
                                <Checkbox
                                  checked={rolePermissions[role.id]?.has(perm.id) || false}
                                  onCheckedChange={() => togglePermission(role.id, perm.id)}
                                />
                                <div>
                                  <span className="text-sm font-medium">{perm.name_ar}</span>
                                  {perm.description_ar && (
                                    <p className="text-xs text-muted-foreground">{perm.description_ar}</p>
                                  )}
                                </div>
                              </label>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end pt-4 border-t">
                      <Button
                        onClick={() => handleSavePermissions(role.id)}
                        disabled={updateRolePermissions.isPending}
                        className="gap-2"
                      >
                        {updateRolePermissions.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        حفظ التغييرات
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteRoleId} onOpenChange={() => setDeleteRoleId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد من حذف هذا الدور؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف هذا الدور وجميع الصلاحيات المرتبطة به. هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteRole}
              className="bg-destructive hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Permissions;
