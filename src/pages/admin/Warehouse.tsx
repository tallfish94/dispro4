import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Warehouse as WarehouseIcon, ClipboardList, Truck } from 'lucide-react';
import WarehouseStockTab from '@/components/warehouse/WarehouseStockTab';
import StockReceiptsTab from '@/components/warehouse/StockReceiptsTab';
import LoadStockTab from '@/components/warehouse/LoadStockTab';
import { useWarehouseStock } from '@/hooks/useWarehouseStock';

const Warehouse: React.FC = () => {
  const { t } = useLanguage();
  const stockData = useWarehouseStock();
  const [activeTab, setActiveTab] = useState('warehouse');

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">{t('stock.title')}</h2>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="warehouse" className="flex items-center gap-1 text-xs">
            <WarehouseIcon className="w-4 h-4" />
            {t('stock.nav_warehouse')}
          </TabsTrigger>
          <TabsTrigger value="receipts" className="flex items-center gap-1 text-xs">
            <ClipboardList className="w-4 h-4" />
            {t('stock.nav_receipts')}
          </TabsTrigger>
          <TabsTrigger value="load" className="flex items-center gap-1 text-xs">
            <Truck className="w-4 h-4" />
            {t('stock.nav_load')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="warehouse">
          <WarehouseStockTab stockData={stockData} />
        </TabsContent>
        <TabsContent value="receipts">
          <StockReceiptsTab stockData={stockData} />
        </TabsContent>
        <TabsContent value="load">
          <LoadStockTab stockData={stockData} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Warehouse;
