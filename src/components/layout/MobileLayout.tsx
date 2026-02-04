import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Users, Package, BarChart3, Settings, LogOut, FileSpreadsheet, UserCheck, Building2, MoreHorizontal, Shield, ShoppingCart, Truck, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import icon from '@/assets/icon.png';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import BranchSelectionDialog from '@/components/auth/BranchSelectionDialog';
import { ALGERIAN_WILAYAS } from '@/data/algerianWilayas';

interface MobileLayoutProps {
  children: React.ReactNode;
}

const MobileLayout: React.FC<MobileLayoutProps> = ({ children }) => {
  const { role, user, logout, activeBranch, switchBranch, showBranchSelection, selectBranch } = useAuth();
  const { t, dir } = useLanguage();
  const location = useLocation();

  // Worker navigation - includes deliveries page
  const workerNavItems = [
    { path: '/', icon: Home, label: t('nav.home') },
    { path: '/my-promos', icon: BarChart3, label: t('nav.my_promos') },
    { path: '/my-deliveries', icon: Truck, label: 'طلبياتي' },
  ];

  // Sales rep navigation
  const salesRepNavItems = [
    { path: '/', icon: Home, label: t('nav.home') },
    { path: '/orders', icon: ShoppingCart, label: 'الطلبيات' },
    { path: '/my-promos', icon: BarChart3, label: t('nav.my_promos') },
  ];

  // Supervisor navigation - view only
  const supervisorNavItems = [
    { path: '/', icon: Home, label: t('nav.home') },
    { path: '/promo-table', icon: FileSpreadsheet, label: t('nav.table') },
    { path: '/stats', icon: BarChart3, label: t('nav.stats') },
    { path: '/orders', icon: ShoppingCart, label: 'الطلبيات' },
  ];

  // Main nav items shown directly (max 4 for mobile)
  const adminMainNavItems = [
    { path: '/', icon: Home, label: t('nav.home') },
    { path: '/promo-table', icon: FileSpreadsheet, label: t('nav.table') },
    { path: '/stats', icon: BarChart3, label: t('nav.stats') },
  ];

  // More menu items
  const adminMoreNavItems = [
    { path: '/orders', icon: ShoppingCart, label: 'الطلبيات' },
    { path: '/activity-logs', icon: Activity, label: 'سجل الأحداث' },
    { path: '/branches', icon: Building2, label: t('nav.branches') },
    { path: '/customers', icon: UserCheck, label: t('nav.customers') },
    { path: '/workers', icon: Users, label: t('nav.workers') },
    { path: '/products', icon: Package, label: t('nav.products') },
    { path: '/permissions', icon: Shield, label: 'الصلاحيات' },
    { path: '/settings', icon: Settings, label: t('nav.settings') },
  ];

  // Determine navigation based on role
  const getNavItems = () => {
    switch (role) {
      case 'admin':
        return { main: adminMainNavItems, more: adminMoreNavItems };
      case 'supervisor':
        return { main: supervisorNavItems, more: [] };
      case 'branch_admin':
        return { main: adminMainNavItems, more: adminMoreNavItems.filter(i => i.path !== '/permissions') };
      default:
        // Check if user has sales_rep custom role - for now default to worker
        return { main: workerNavItems, more: [] };
    }
  };

  const { main: mainNavItems, more: moreNavItems } = getNavItems();
  const isMoreActive = moreNavItems.some(item => location.pathname === item.path);

  return (
    <div className="min-h-screen bg-background flex flex-col" dir={dir}>
      {/* Header */}
      <header className="sticky top-0 z-50 bg-secondary text-secondary-foreground safe-top">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10">
              <img src={icon} alt="Laser Food Icon" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Laser Food</h1>
              <p className="text-xs text-muted-foreground">
                {user?.full_name || t('workers.role_admin')}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Branch Selector for Admin */}
            {role === 'admin' && (
              <button
                onClick={switchBranch}
                className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
                title={activeBranch ? activeBranch.name : 'جميع الفروع'}
              >
                <span className="text-sm font-bold text-primary">
                  {activeBranch 
                    ? ALGERIAN_WILAYAS.find(w => w.name === activeBranch.wilaya)?.code || '∞'
                    : '∞'}
                </span>
              </button>
            )}
            
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-accent transition-colors"
              aria-label={t('auth.logout')}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto pb-20">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-secondary border-t border-border safe-bottom z-50">
        <div className="flex items-center justify-around py-2">
          {mainNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors',
                  isActive
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            );
          })}
          
          {/* More Menu for Admin */}
          {role === 'admin' && moreNavItems.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={cn(
                    'flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors',
                    isMoreActive
                      ? 'text-primary bg-primary/10'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <MoreHorizontal className="w-5 h-5" />
                  <span className="text-xs font-medium">المزيد</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="w-48 mb-2">
                {moreNavItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <DropdownMenuItem key={item.path} asChild>
                      <Link
                        to={item.path}
                        className={cn(
                          'flex items-center gap-3 w-full cursor-pointer',
                          isActive && 'text-primary font-semibold'
                        )}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </nav>

      {/* Branch Selection Dialog */}
      <BranchSelectionDialog
        open={showBranchSelection}
        onSelectBranch={selectBranch}
      />
    </div>
  );
};

export default MobileLayout;