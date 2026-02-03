import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Users, Package, BarChart3, Settings, LogOut, FileSpreadsheet, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface MobileLayoutProps {
  children: React.ReactNode;
}

const MobileLayout: React.FC<MobileLayoutProps> = ({ children }) => {
  const { role, user, logout } = useAuth();
  const location = useLocation();

  const workerNavItems = [
    { path: '/', icon: Home, label: 'الرئيسية' },
    { path: '/my-promos', icon: BarChart3, label: 'عروضي' },
  ];

  const adminNavItems = [
    { path: '/', icon: Home, label: 'الرئيسية' },
    { path: '/promo-table', icon: FileSpreadsheet, label: 'الجدول' },
    { path: '/customers', icon: UserCheck, label: 'العملاء' },
    { path: '/workers', icon: Users, label: 'العمال' },
    { path: '/products', icon: Package, label: 'المنتجات' },
    { path: '/stats', icon: BarChart3, label: 'الإحصائيات' },
  ];

  const navItems = role === 'admin' ? adminNavItems : workerNavItems;

  return (
    <div className="min-h-screen bg-background flex flex-col" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-secondary text-secondary-foreground safe-top">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">
                {user?.full_name?.charAt(0) || 'A'}
              </span>
            </div>
            <div>
              <h1 className="font-bold text-lg">Aroma Proma</h1>
              <p className="text-xs text-muted-foreground">
                {user?.full_name || 'مدير النظام'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-accent transition-colors"
            aria-label="تسجيل الخروج"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto pb-20">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-secondary border-t border-border safe-bottom z-50">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => {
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
        </div>
      </nav>
    </div>
  );
};

export default MobileLayout;
