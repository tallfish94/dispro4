import React, { useState, useCallback } from 'react';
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
import { Plus, Minus, Package, Gift } from 'lucide-react';
import { Product } from '@/types/database';
import { useLanguage } from '@/contexts/LanguageContext';
import ProductOfferBadge from '@/components/offers/ProductOfferBadge';

interface ProductQuantityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onConfirm: (productId: string, quantity: number) => void;
  unitPrice?: number;
}

const ProductQuantityDialog: React.FC<ProductQuantityDialogProps> = ({
  open,
  onOpenChange,
  product,
  onConfirm,
  unitPrice = 0,
}) => {
  const { t, dir } = useLanguage();
  const [quantity, setQuantity] = useState(1);
  const [giftPieces, setGiftPieces] = useState(0);

  const handleConfirm = () => {
    if (product && quantity > 0) {
      onConfirm(product.id, quantity);
      setQuantity(1);
      setGiftPieces(0);
      onOpenChange(false);
    }
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity(Math.max(1, quantity + delta));
  };

  const handleGiftCalculated = useCallback((pieces: number) => {
    setGiftPieces(pieces);
  }, []);

  // Reset gift pieces when dialog closes
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setGiftPieces(0);
      setQuantity(1);
    }
    onOpenChange(isOpen);
  };

  if (!product) return null;

  const basePieces = quantity * product.pieces_per_box;
  const totalPieces = basePieces + giftPieces;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm" dir={dir}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            {t('orders.add_product')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Product Info */}
          <div className="bg-muted/50 rounded-lg p-4 text-center space-y-2">
            <h3 className="font-bold text-lg">{product.name}</h3>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <Badge variant="secondary" className="text-xs">
                {product.pieces_per_box} {t('products.piece_per_box')}
              </Badge>
              {unitPrice > 0 && (
                <Badge variant="outline" className="text-xs text-primary font-bold">
                  {unitPrice.toLocaleString()} {t('common.currency')}
                </Badge>
              )}
            </div>
          </div>

          {/* Quantity Selector */}
          <div className="space-y-3">
            <Label className="text-center block">{t('orders.quantity_boxes')}</Label>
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
            
            {/* Total pieces info with gift highlight */}
            <div className="text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                {t('orders.total')}: <span className="font-bold text-foreground">{basePieces}</span> {t('offers.unit_piece')}
              </p>
              {unitPrice > 0 && (
                <p className="text-sm font-bold text-primary">
                  {t('orders.grand_total')}: {(unitPrice * quantity).toLocaleString()} {t('common.currency')}
                </p>
              )}
              {/* Gift pieces highlight */}
              {giftPieces > 0 && (
                <div className="bg-green-100 dark:bg-green-900/30 border border-green-500 rounded-lg p-3 animate-pulse">
                  <div className="flex items-center justify-center gap-2">
                    <Gift className="w-5 h-5 text-green-600 dark:text-green-400" />
                    <span className="font-bold text-green-700 dark:text-green-300">
                      +{giftPieces} {t('offers.unit_piece')} {t('common.free')}
                      {product.pieces_per_box > 1 && giftPieces >= product.pieces_per_box && (
                        <span className="text-green-600 dark:text-green-400 font-normal">
                          {' '}({Math.floor(giftPieces / product.pieces_per_box)} {t('offers.unit_box')}{giftPieces % product.pieces_per_box > 0 ? ` + ${giftPieces % product.pieces_per_box} ${t('offers.unit_piece')}` : ''})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-green-300 dark:border-green-700">
                    <p className="text-sm font-bold text-green-800 dark:text-green-200">
                      {t('orders.customer_gets')}: {totalPieces} {t('offers.unit_piece')}
                      {product.pieces_per_box > 1 && (
                        <span className="font-normal text-green-600 dark:text-green-400">
                          {' '}({Math.floor(totalPieces / product.pieces_per_box)} {t('offers.unit_box')}{totalPieces % product.pieces_per_box > 0 ? ` + ${totalPieces % product.pieces_per_box} ${t('offers.unit_piece')}` : ''})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400">
                      ({t('orders.pays_for')} {basePieces} {t('offers.unit_piece')})
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Product Offers */}
          <ProductOfferBadge 
            productId={product.id} 
            quantity={quantity} 
            piecesPerBox={product.pieces_per_box}
            onGiftCalculated={handleGiftCalculated}
          />
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleConfirm}>
            <Plus className="w-4 h-4 ms-2" />
            {t('orders.add_to_order')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductQuantityDialog;
