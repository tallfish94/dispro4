import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Users, Coffee, LogOut, Info } from 'lucide-react';

const Settings: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">الإعدادات</h2>

      {/* User Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="w-5 h-5" />
            معلومات الحساب
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">الاسم</span>
            <span className="font-medium">{user?.full_name || 'مدير النظام'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">اسم المستخدم</span>
            <span className="font-medium">@{user?.username || 'admin'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">الصلاحية</span>
            <span className="bg-primary/10 text-primary px-2 py-1 rounded text-sm font-medium">
              مدير
            </span>
          </div>
        </CardContent>
      </Card>

      {/* App Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Coffee className="w-5 h-5" />
            معلومات التطبيق
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">اسم التطبيق</span>
            <span className="font-medium">Laser Food</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">الإصدار</span>
            <span className="font-medium">1.0.0</span>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Info className="w-5 h-5" />
            عن التطبيق
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">
            نظام Laser Food لإدارة العروض الترويجية للقهوة. يتيح للعمال تسجيل العروض المقدمة للعملاء 
            ويوفر للمدراء إحصائيات شاملة عن أداء كل عامل.
          </p>
        </CardContent>
      </Card>

      {/* Logout */}
      <Button
        variant="destructive"
        className="w-full"
        size="lg"
        onClick={logout}
      >
        <LogOut className="w-4 h-4 ml-2" />
        تسجيل الخروج
      </Button>
    </div>
  );
};

export default Settings;
