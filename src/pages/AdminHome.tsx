import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useNavigation } from '@/hooks/useNavigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card } from '@/components/ui/card';

const AdminHome: React.FC = () => {
  const navigate = useNavigate();
  const { main, more } = useNavigation();
  const { t } = useLanguage();

  // Combine all nav items except home
  const allItems = [...main, ...more].filter(item => item.path !== '/');

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">{t('nav.home')}</h2>
      <div className="grid grid-cols-4 gap-2">
        {allItems.map((item) => (
          <Card
            key={item.path}
            className="flex flex-col items-center justify-center p-2.5 gap-1.5 cursor-pointer hover:bg-accent/50 active:scale-95 transition-all"
            onClick={() => navigate(item.path)}
          >
            <item.icon className="w-5 h-5 text-primary" />
            <span className="text-[10px] font-medium text-center leading-tight">{item.label}</span>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AdminHome;
