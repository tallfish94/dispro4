import { useMemo } from 'react';
import { Home, Users, Package, BarChart3, Settings, FileSpreadsheet, UserCheck, Building2, Shield, ShoppingCart, Truck, Activity, Store, BookOpen, UserCog } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkerPermissions } from '@/hooks/usePermissions';
import { useLanguage } from '@/contexts/LanguageContext';
import { LucideIcon } from 'lucide-react';

export interface NavItem {
  path: string;
  icon: LucideIcon;
  label: string;
}

export const useNavigation = () => {
  const { role } = useAuth();
  const { data: permissions, isLoading } = useWorkerPermissions();
  const { t } = useLanguage();

  const hasPermission = (code: string) => {
    // Admin has all permissions
    if (role === 'admin') return true;
    return permissions?.some(p => p.permission_code === code) ?? false;
  };

  const navItems = useMemo(() => {
    // Admin gets full navigation
    if (role === 'admin') {
      return {
        main: [
          { path: '/', icon: Home, label: t('nav.home') },
          { path: '/promo-table', icon: FileSpreadsheet, label: t('nav.table') },
          { path: '/stats', icon: BarChart3, label: t('nav.stats') },
        ],
        more: [
          { path: '/orders', icon: ShoppingCart, label: 'الطلبيات' },
          { path: '/customer-accounts', icon: UserCog, label: 'حسابات التجار' },
          { path: '/activity-logs', icon: Activity, label: 'سجل الأحداث' },
          { path: '/nearby-stores', icon: Store, label: 'البحث عن المحلات' },
          { path: '/branches', icon: Building2, label: t('nav.branches') },
          { path: '/customers', icon: UserCheck, label: t('nav.customers') },
          { path: '/workers', icon: Users, label: t('nav.workers') },
          { path: '/products', icon: Package, label: t('nav.products') },
          { path: '/permissions', icon: Shield, label: 'الصلاحيات' },
          { path: '/settings', icon: Settings, label: t('nav.settings') },
          { path: '/guide', icon: BookOpen, label: 'دليل الاستخدام' },
        ],
      };
    }

    // Supervisor navigation
    if (role === 'supervisor') {
      return {
        main: [
          { path: '/', icon: Home, label: t('nav.home') },
          { path: '/promo-table', icon: FileSpreadsheet, label: t('nav.table') },
          { path: '/stats', icon: BarChart3, label: t('nav.stats') },
          { path: '/orders', icon: ShoppingCart, label: 'الطلبيات' },
        ],
        more: [
          { path: '/nearby-stores', icon: Store, label: 'البحث عن المحلات' },
          { path: '/guide', icon: BookOpen, label: 'دليل الاستخدام' },
        ],
      };
    }

    // Branch admin navigation
    if (role === 'branch_admin') {
      return {
        main: [
          { path: '/', icon: Home, label: t('nav.home') },
          { path: '/promo-table', icon: FileSpreadsheet, label: t('nav.table') },
          { path: '/stats', icon: BarChart3, label: t('nav.stats') },
        ],
        more: [
          { path: '/orders', icon: ShoppingCart, label: 'الطلبيات' },
          { path: '/customer-accounts', icon: UserCog, label: 'حسابات التجار' },
          { path: '/activity-logs', icon: Activity, label: 'سجل الأحداث' },
          { path: '/nearby-stores', icon: Store, label: 'البحث عن المحلات' },
          { path: '/branches', icon: Building2, label: t('nav.branches') },
          { path: '/customers', icon: UserCheck, label: t('nav.customers') },
          { path: '/workers', icon: Users, label: t('nav.workers') },
          { path: '/products', icon: Package, label: t('nav.products') },
          { path: '/settings', icon: Settings, label: t('nav.settings') },
          { path: '/guide', icon: BookOpen, label: 'دليل الاستخدام' },
        ],
      };
    }

    // Worker - build navigation based on permissions
    const mainItems: NavItem[] = [];
    const moreItems: NavItem[] = [];

    // Home is always available for all workers
    mainItems.push({ path: '/', icon: Home, label: t('nav.home') });

    // Orders page - for sales reps
    if (hasPermission('view_orders') || hasPermission('create_orders') || hasPermission('page_orders')) {
      mainItems.push({ path: '/orders', icon: ShoppingCart, label: 'الطلبيات' });
    }

    // My Promos page - for workers with promo access
    if (hasPermission('page_my_promos')) {
      mainItems.push({ path: '/my-promos', icon: BarChart3, label: t('nav.my_promos') });
    }

    // My Deliveries page - for delivery workers
    if (hasPermission('view_assigned_orders') || hasPermission('update_order_status')) {
      mainItems.push({ path: '/my-deliveries', icon: Truck, label: 'طلبياتي' });
    }

    // Customers page
    if (hasPermission('page_customers')) {
      moreItems.push({ path: '/customers', icon: UserCheck, label: t('nav.customers') });
    }

    // Products page
    if (hasPermission('page_products')) {
      moreItems.push({ path: '/products', icon: Package, label: t('nav.products') });
    }

    // Guide page - always available for workers
    moreItems.push({ path: '/guide', icon: BookOpen, label: 'دليل الاستخدام' });

    return { main: mainItems, more: moreItems };
  }, [role, permissions, t]);

  return { ...navItems, isLoading, hasPermission };
};
