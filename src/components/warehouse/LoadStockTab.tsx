import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Loader2, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { useWarehouseStock } from '@/hooks/useWarehouseStock';

interface LoadItem {
  product_id: string;
  quantity: number;
}

interface Props {
  stockData: ReturnType<typeof useWarehouseStock>;
}

const LoadStockTab: React.FC<Props> = ({ stockData }) => {
  const { t } = useLanguage();
  const { warehouseStock, workers, loadToWorker, isLoading, branchId } = stockData;

  const [selectedWorker, setSelectedWorker] = useState('');
  const [items, setItems] = useState<LoadItem[]>([{ product_id: '', quantity: 1 }]);
  const [isSaving, setIsSaving] = useState(false);

  const addItem = () => {
    setItems(prev => [...prev, { product_id: '', quantity: 1 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(prev => prev.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof LoadItem, value: string | number) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const getAvailableQuantity = (productId: string) => {
    return warehouseStock.find(s => s.product_id === productId)?.quantity || 0;
  };

  const handleLoad = async () => {
    if (!selectedWorker) {
      toast.error(t('stock.select_worker'));
      return;
    }

    const validItems = items.filter(i => i.product_id && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error(t('stock.add_products'));
      return;
    }

    setIsSaving(true);
    try {
      await loadToWorker(selectedWorker, validItems);
      toast.success(t('stock.loaded_success'));
      setSelectedWorker('');
      setItems([{ product_id: '', quantity: 1 }]);
    } catch (error: any) {
      console.error('Error loading stock:', error);
      toast.error(error.message || t('common.error'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!branchId) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-muted-foreground">
          {t('branches.select_branch')}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Truck className="w-5 h-5 text-primary" />
        {t('stock.load_to_worker')}
      </h3>

      <Card>
        <CardContent className="p-4 space-y-4">
          {/* Worker Selection */}
          <div className="space-y-2">
            <Label>{t('stock.select_worker')}</Label>
            <Select value={selectedWorker} onValueChange={setSelectedWorker}>
              <SelectTrigger>
                <SelectValue placeholder={t('stock.select_worker')} />
              </SelectTrigger>
              <SelectContent>
                {workers.map(w => (
                  <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Products */}
          <div className="space-y-2">
            <Label>{t('stock.load_products')}</Label>
            {items.map((item, index) => {
              const available = getAvailableQuantity(item.product_id);
              return (
                <div key={index} className="space-y-1">
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Select value={item.product_id} onValueChange={v => updateItem(index, 'product_id', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('stock.product')} />
                        </SelectTrigger>
                        <SelectContent>
                          {warehouseStock.map(s => (
                            <SelectItem key={s.product_id} value={s.product_id}>
                              {s.product?.name} ({s.quantity})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        min={1}
                        max={available}
                        value={item.quantity}
                        onChange={e => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                        className="text-center"
                      />
                    </div>
                    {items.length > 1 && (
                      <Button variant="ghost" size="icon" onClick={() => removeItem(index)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                  {item.product_id && (
                    <p className="text-xs text-muted-foreground">
                      {t('stock.available')}: {available}
                    </p>
                  )}
                </div>
              );
            })}
            <Button variant="outline" size="sm" onClick={addItem} className="w-full">
              <Plus className="w-4 h-4 ml-1" />
              {t('stock.add_products')}
            </Button>
          </div>

          <Button onClick={handleLoad} disabled={isSaving} className="w-full">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
            {t('stock.confirm_load')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoadStockTab;
