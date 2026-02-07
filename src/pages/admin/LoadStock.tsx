import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Loader2, Trash2, Truck, AlertTriangle, Package, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useWarehouseStock } from '@/hooks/useWarehouseStock';
import { useWorkerLoadSuggestions } from '@/hooks/useStockAlerts';

interface LoadItem {
  product_id: string;
  quantity: number;
}

const LoadStock: React.FC = () => {
  const { t } = useLanguage();
  const { warehouseStock, workers, loadToWorker, isLoading, branchId } = useWarehouseStock();

  const [selectedWorker, setSelectedWorker] = useState('');
  const [items, setItems] = useState<LoadItem[]>([{ product_id: '', quantity: 1 }]);
  const [isSaving, setIsSaving] = useState(false);

  const { data: suggestions = [], isLoading: suggestionsLoading } = useWorkerLoadSuggestions(
    selectedWorker || null
  );

  // Auto-fill items from suggestions when worker is selected
  useEffect(() => {
    if (selectedWorker && suggestions.length > 0) {
      const autoItems = suggestions
        .filter(s => s.suggested_load > 0)
        .map(s => ({ product_id: s.product_id, quantity: s.suggested_load }));
      
      if (autoItems.length > 0) {
        setItems(autoItems);
      } else {
        setItems([{ product_id: '', quantity: 1 }]);
      }
    }
  }, [selectedWorker, suggestions]);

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

  const getSuggestion = (productId: string) => {
    return suggestions.find(s => s.product_id === productId);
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

  // Summary of suggestions
  const hasDeficit = suggestions.some(s => s.suggested_load > 0);
  const totalDeficit = suggestions.reduce((sum, s) => sum + s.suggested_load, 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!branchId) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-bold mb-4">{t('stock.load_to_worker')}</h2>
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            {t('branches.select_branch')}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Truck className="w-5 h-5 text-primary" />
        {t('stock.load_to_worker')}
      </h2>

      <Card>
        <CardContent className="p-4 space-y-4">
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

          {/* Worker Stock Summary */}
          {selectedWorker && !suggestionsLoading && suggestions.length > 0 && (
            <Card className={hasDeficit ? 'border-destructive/50 bg-destructive/5' : 'border-green-500/50 bg-green-50 dark:bg-green-950/20'}>
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  {hasDeficit ? (
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  ) : (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  )}
                  <span className="font-semibold text-sm">
                    {hasDeficit ? t('stock.needs_loading') : t('stock.stock_sufficient')}
                  </span>
                  {hasDeficit && (
                    <Badge variant="destructive" className="ms-auto text-xs">
                      {totalDeficit} {t('stock.boxes')}
                    </Badge>
                  )}
                </div>

                <div className="space-y-1">
                  {suggestions.map(s => (
                    <div key={s.product_id} className="flex items-center justify-between text-xs">
                      <span className="font-medium">{s.product_name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground">
                          {t('stock.in_truck')}: <strong>{s.current_stock}</strong>
                        </span>
                        <span className="text-muted-foreground">
                          {t('stock.orders_need')}: <strong>{s.pending_orders_quantity}</strong>
                        </span>
                        {s.suggested_load > 0 ? (
                          <Badge variant="destructive" className="text-xs">
                            +{s.suggested_load}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                            ✓
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {suggestionsLoading && selectedWorker && (
            <div className="flex items-center justify-center py-3">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          )}

          <div className="space-y-2">
            <Label>{t('stock.load_products')}</Label>
            {items.map((item, index) => {
              const available = getAvailableQuantity(item.product_id);
              const suggestion = getSuggestion(item.product_id);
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
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{t('stock.available')}: {available}</span>
                      {suggestion && (
                        <>
                          <span>|</span>
                          <span>{t('stock.in_truck')}: {suggestion.current_stock}</span>
                          <span>|</span>
                          <span>{t('stock.orders_need')}: {suggestion.pending_orders_quantity}</span>
                        </>
                      )}
                    </div>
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

export default LoadStock;
