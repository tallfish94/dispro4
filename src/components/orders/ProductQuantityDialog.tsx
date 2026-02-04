import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, Package, Receipt, ReceiptText } from 'lucide-react';
import { Product } from '@/types/database';

interface ProductQuantityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onConfirm: (productId: string, quantity: number) => void;
}

const ProductQuantityDialog: React.FC<ProductQuantityDialogProps> = ({
  open,
  onOpenChange,
  product,
  onConfirm,
}) => {
  const [quantity, setQuantity] = useState(1);

  const handleConfirm = () => {
    if (product && quantity > 0) {
      onConfirm(product.id, quantity);
      setQuantity(1);
      onOpenChange(false);
    }
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity(Math.max(1, quantity + delta));
  };

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            إضافة منتج
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Product Info */}
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <h3 className="font-bold text-lg mb-2">{product.name}</h3>
            <Badge variant="secondary" className="text-xs">
              {product.pieces_per_box} قطعة / علبة
            </Badge>
          </div>

          {/* Quantity Selector */}
          <div className="space-y-3">
            <Label className="text-center block">الكمية (بالعلبة)</Label>
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={() => handleQuantityChange(-1)}
                disabled={quantity <= 1}
              >
                <Minus className="w-5 h-5" />
              </Button>
              
              <div className="relative">
                <Input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-24 h-14 text-center text-2xl font-bold"
                />
              </div>
              
              <Button
                variant="outline"
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={() => handleQuantityChange(1)}
              >
                <Plus className="w-5 h-5" />
              </Button>
            </div>
            
            {/* Total pieces info */}
            <p className="text-center text-sm text-muted-foreground">
              الإجمالي: <span className="font-bold text-foreground">{quantity * product.pieces_per_box}</span> قطعة
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button onClick={handleConfirm}>
            <Plus className="w-4 h-4 ml-2" />
            إضافة للطلبية
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductQuantityDialog;
