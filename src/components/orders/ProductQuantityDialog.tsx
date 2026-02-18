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
import { Switch } from '@/components/ui/switch';
import { Plus, Minus, Package, Gift, Check } from 'lucide-react';
import { Product } from '@/types/database';
import { useLanguage } from '@/contexts/LanguageContext';
import ProductOfferBadge from '@/components/offers/ProductOfferBadge';

export interface GiftInfo {
  giftQuantity: number; // gift in boxes
  giftPieces: number;   // gift in pieces (total)
  offerId?: string;
}

interface ProductQuantityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onConfirm: (productId: string, quantity: number, giftInfo?: GiftInfo, isUnitSale?: boolean) => void;
  unitPrice?: number;
  unitPiecePrice?: number;
}

const ProductQuantityDialog: React.FC<ProductQuantityDialogProps> = ({
  open,
  onOpenChange,
  product,
  onConfirm,
  unitPrice = 0,
  unitPiecePrice = 0,
}) => {
  const { t, dir } = useLanguage();
  const [quantity, setQuantity] = useState(1);
  const [giftPieces, setGiftPieces] = useState(0);
  const [offerApplied, setOfferApplied] = useState(false);
  const [isUnitSale, setIsUnitSale] = useState(false);

  const handleConfirm = () => {
    if (product && quantity > 0) {
      if (isUnitSale) {
        // Unit sale: quantity is in pieces, no gift logic
        onConfirm(product.id, quantity, undefined, true);
      } else {
        const giftBoxes = product.pieces_per_box > 0 ? Math.floor(giftPieces / product.pieces_per_box) : 0;
        
        if (offerApplied && giftPieces > 0) {
          onConfirm(product.id, quantity, {
            giftQuantity: giftBoxes,
            giftPieces: giftPieces,
          });
        } else {
          onConfirm(product.id, quantity);
        }
      }
      setQuantity(1);
      setGiftPieces(0);
      setOfferApplied(false);
      setIsUnitSale(false);
      onOpenChange(false);
    }
  };

  const handleQuantityChange = (delta: number) => {
    if (offerApplied) {
      // Reset offer when quantity changes
      setOfferApplied(false);
    }
    setQuantity(Math.max(1, quantity + delta));
  };

  const handleGiftCalculated = useCallback((pieces: number) => {
    setGiftPieces(pieces);
    // Reset offer applied when gift changes
    setOfferApplied(false);
  }, []);

  const handleApplyOffer = () => {
    if (!product || giftPieces <= 0) return;
    const giftBoxes = product.pieces_per_box > 0 ? Math.floor(giftPieces / product.pieces_per_box) : 0;
    if (giftBoxes > 0) {
      setQuantity(prev => prev + giftBoxes);
    }
    setOfferApplied(true);
  };

  // Reset when dialog closes
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setGiftPieces(0);
      setQuantity(1);
      setOfferApplied(false);
      setIsUnitSale(false);
    }
    onOpenChange(isOpen);
  };

  // Reset when quantity input changes directly
  const handleQuantityInput = (value: string) => {
    if (offerApplied) setOfferApplied(false);
    setQuantity(Math.max(1, parseInt(value) || 1));
  };

  if (!product) return null;

  const giftBoxes = product.pieces_per_box > 0 ? Math.floor(giftPieces / product.pieces_per_box) : 0;
  const giftRemainingPieces = product.pieces_per_box > 0 ? giftPieces % product.pieces_per_box : 0;
  
  // Calculate base quantity (without gift) for price calculation
  const baseQuantity = offerApplied ? quantity - giftBoxes : quantity;
  const basePieces = isUnitSale ? quantity : baseQuantity * product.pieces_per_box;
  const totalPieces = isUnitSale ? quantity : (quantity * product.pieces_per_box + (offerApplied ? 0 : giftPieces));

  // Current display price
  const displayPrice = isUnitSale ? unitPiecePrice : unitPrice;
  const displayTotal = isUnitSale ? (unitPiecePrice * quantity) : (unitPrice * baseQuantity);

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
              {displayPrice > 0 && (
                <Badge variant="outline" className="text-xs text-primary font-bold">
                  {displayPrice.toLocaleString()} {t('common.currency')}/{isUnitSale ? t('offers.unit_piece') : t('offers.unit_box')}
                </Badge>
              )}
            </div>

            {/* Unit Sale Switch */}
            {product.allow_unit_sale && product.pieces_per_box > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2 border-t border-border mt-2">
                <Label htmlFor="unit-sale-switch" className="text-sm cursor-pointer">
                  {t('offers.unit_box')}
                </Label>
                <Switch
                  id="unit-sale-switch"
                  checked={isUnitSale}
                  onCheckedChange={(checked) => {
                    setIsUnitSale(checked);
                    setQuantity(1);
                    setOfferApplied(false);
                    setGiftPieces(0);
                  }}
                />
                <Label htmlFor="unit-sale-switch" className="text-sm cursor-pointer">
                  {t('offers.unit_piece')}
                </Label>
              </div>
            )}
          </div>

          {/* Quantity Selector */}
          <div className="space-y-3">
            <Label className="text-center block">
              {isUnitSale ? t('orders.quantity_pieces') || 'الكمية (قطع)' : t('orders.quantity_boxes')}
            </Label>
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
                  onChange={(e) => handleQuantityInput(e.target.value)}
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
            <div className="text-center space-y-2">
              {!isUnitSale && (
                <p className="text-sm text-muted-foreground">
                  {t('orders.total')}: <span className="font-bold text-foreground">{basePieces}</span> {t('offers.unit_piece')}
                </p>
              )}
              {displayPrice > 0 && (
                <p className="text-sm font-bold text-primary">
                  {t('orders.grand_total')}: {displayTotal.toLocaleString()} {t('common.currency')}
                </p>
              )}

              {/* Gift section - only for box sales */}
              {!isUnitSale && giftPieces > 0 && !offerApplied && (
                <div className="bg-green-100 dark:bg-green-900/30 border border-green-500 rounded-lg p-3">
                  <div className="flex items-center justify-center gap-2">
                    <Gift className="w-5 h-5 text-green-600 dark:text-green-400" />
                    <span className="font-bold text-green-700 dark:text-green-300">
                      +{giftPieces} {t('offers.unit_piece')} {t('common.free')}
                      {(giftBoxes > 0 || giftRemainingPieces > 0) && (
                        <span className="text-green-600 dark:text-green-400 font-normal">
                          {' '}({giftBoxes > 0 ? `${giftBoxes} ${t('offers.unit_box')}` : ''}{giftBoxes > 0 && giftRemainingPieces > 0 ? ' + ' : ''}{giftRemainingPieces > 0 ? `${giftRemainingPieces} ${t('offers.unit_piece')}` : ''})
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

                  <Button
                    className="w-full mt-3 bg-green-600 hover:bg-green-700 text-white"
                    onClick={handleApplyOffer}
                  >
                    <Gift className="w-4 h-4 ms-2" />
                    {t('offers.apply_offer')} ({giftBoxes > 0 ? `+${giftBoxes} ${t('offers.unit_box')}` : ''}{giftBoxes > 0 && giftRemainingPieces > 0 ? ' + ' : ''}{giftRemainingPieces > 0 ? `+${giftRemainingPieces} ${t('offers.unit_piece')}` : ''})
                  </Button>
                </div>
              )}

              {/* Offer Applied Confirmation */}
              {!isUnitSale && offerApplied && (
                <div className="bg-green-600 text-white rounded-lg p-3">
                  <div className="flex items-center justify-center gap-2">
                    <Check className="w-5 h-5" />
                    <span className="font-bold">
                      {t('offers.offer_applied_success')}
                    </span>
                  </div>
                  <p className="text-sm mt-1 text-green-100">
                    {giftBoxes > 0 && (
                      <>{t('orders.total')}: {quantity} {t('offers.unit_box')} ({baseQuantity} + {giftBoxes} {t('common.free')})</>
                    )}
                    {giftBoxes > 0 && giftRemainingPieces > 0 && <br />}
                    {giftRemainingPieces > 0 && (
                      <>+ {giftRemainingPieces} {t('offers.unit_piece')} {t('common.free')}</>
                    )}
                    {giftBoxes === 0 && giftRemainingPieces > 0 && (
                      <>{giftPieces} {t('offers.unit_piece')} {t('common.free')}</>
                    )}
                  </p>
                  {displayPrice > 0 && (
                    <p className="text-sm mt-1 text-green-100">
                      {t('orders.pays_for')}: {displayTotal.toLocaleString()} {t('common.currency')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Product Offers - only for box sales */}
          {!isUnitSale && !offerApplied && (
            <ProductOfferBadge 
              productId={product.id} 
              quantity={quantity} 
              piecesPerBox={product.pieces_per_box}
              onGiftCalculated={handleGiftCalculated}
            />
          )}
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
