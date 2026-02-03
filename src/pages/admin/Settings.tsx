import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Users, Coffee, LogOut, Info, Globe } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import icon from '@/assets/icon.png';

const Settings: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return t('workers.role_admin');
      case 'supervisor': return t('workers.role_supervisor');
      case 'worker': return t('workers.role_worker');
      default: return role;
    }
  };

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">{t('settings.title')}</h2>

      {/* Language Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Globe className="w-5 h-5" />
            {t('settings.language')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={language} onValueChange={(val) => setLanguage(val as 'ar' | 'fr')}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ar">
                <span className="flex items-center gap-2">
                  🇩🇿 {t('settings.arabic')}
                </span>
              </SelectItem>
              <SelectItem value="fr">
                <span className="flex items-center gap-2">
                  🇫🇷 {t('settings.french')}
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* User Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="w-5 h-5" />
            {t('settings.account_info')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('common.name')}</span>
            <span className="font-medium">{user?.full_name || t('workers.role_admin')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('auth.username')}</span>
            <span className="font-medium">@{user?.username || 'admin'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('workers.role')}</span>
            <span className="bg-primary/10 text-primary px-2 py-1 rounded text-sm font-medium">
              {getRoleLabel(user?.role || 'admin')}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* App Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Coffee className="w-5 h-5" />
            {t('settings.app_info')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">{t('app.name')}</span>
            <div className="flex items-center gap-2">
              <img src={icon} alt="Laser Food" className="w-6 h-6" />
              <span className="font-medium">Laser Food</span>
            </div>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('settings.version')}</span>
            <span className="font-medium">1.0.0</span>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Info className="w-5 h-5" />
            {t('settings.about')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t('settings.about_text')}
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
        <LogOut className="w-4 h-4 ms-2" />
        {t('auth.logout')}
      </Button>
    </div>
  );
};

export default Settings;