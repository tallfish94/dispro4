import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Package } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface ProductOption {
  id: string;
  name: string;
  warehouseQty: number;
}

interface ProductPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductOption[];
  selectedProductIds: string[];
  onSelect: (productId: string) => void;
}

const ProductPickerDialog: React.FC<ProductPickerDialogProps> = ({
  open,
  onOpenChange,
  products,
  selectedProductIds,
  onSelect,
}) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            {t('stock.product')}
          </DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('common.search')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto space-y-1.5">
          {filtered.map(p => {
            const isSelected = selectedProductIds.includes(p.id);
            const isOutOfStock = p.warehouseQty === 0;
            return (
              <button
                key={p.id}
                disabled={isSelected}
                className={`w-full flex items-center justify-between rounded-lg border px-4 py-3 text-start transition-colors
                  ${isSelected ? 'bg-muted border-primary/30 opacity-60 cursor-not-allowed' : 'hover:bg-accent cursor-pointer'}
                  ${isOutOfStock && !isSelected ? 'border-destructive/30' : ''}
                `}
                onClick={() => {
                  if (!isSelected) {
                    onSelect(p.id);
                    onOpenChange(false);
                    setSearch('');
                  }
                }}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isOutOfStock ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                    <Package className={`w-4 h-4 ${isOutOfStock ? 'text-destructive' : 'text-primary'}`} />
                  </div>
                  <span className={`font-medium text-sm ${isOutOfStock ? 'text-destructive' : ''}`}>{p.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={isOutOfStock ? 'destructive' : 'secondary'} className="text-xs">
                    {p.warehouseQty}
                  </Badge>
                  {isSelected && (
                    <Badge variant="outline" className="text-xs">✓</Badge>
                  )}
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-4">
              {t('common.no_results')}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProductPickerDialog;
