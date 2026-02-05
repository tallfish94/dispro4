import React, { useState, useEffect } from 'react';
import { Gift, Package, Calendar, Users, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useLanguage } from '@/contexts/LanguageContext';
import { ProductOfferWithDetails } from '@/types/productOffer';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ar, fr, enUS } from 'date-fns/locale';

interface ProductOfferBadgeProps {
  productId: string;
  quantity: number;
}

const ProductOfferBadge: React.FC<ProductOfferBadgeProps> = ({ productId, quantity }) => {
  const { t, language, dir } = useLanguage();
  const [offers, setOffers] = useState<ProductOfferWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOffer, setSelectedOffer] = useState<ProductOfferWithDetails | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const dateLocale = language === 'ar' ? ar : language === 'fr' ? fr : enUS;

  useEffect(() => {
    fetchProductOffers();
  }, [productId]);

  const fetchProductOffers = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('product_offers')
        .select(`
          *,
          product:products!product_offers_product_id_fkey(id, name),
          gift_product:products!product_offers_gift_product_id_fkey(id, name)
        `)
        .eq('product_id', productId)
        .eq('is_active', true)
        .or(`start_date.is.null,start_date.lte.${today}`)
        .or(`end_date.is.null,end_date.gte.${today}`)
        .order('priority', { ascending: false });

      if (error) throw error;
      setOffers(data || []);
    } catch (error) {
      console.error('Error fetching product offers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getUnitLabel = (unit: string) => {
    return unit === 'box' ? t('offers.unit_box') : t('offers.unit_piece');
  };

  const getGiftText = (offer: ProductOfferWithDetails) => {
    const unitLabel = getUnitLabel(offer.gift_quantity_unit || 'piece');
    if (offer.gift_type === 'same_product') {
      return `${offer.gift_quantity} ${unitLabel} ${t('common.free')}`;
    } else if (offer.gift_type === 'different_product' && offer.gift_product) {
      return `${offer.gift_quantity} ${unitLabel} ${offer.gift_product.name}`;
    } else if (offer.gift_type === 'discount') {
      return `${offer.discount_percentage}% ${t('offers.discount')}`;
    }
    return '';
  };

  const getWorkerRewardText = (offer: ProductOfferWithDetails) => {
    if (offer.worker_reward_type === 'none') return null;
    if (offer.worker_reward_type === 'fixed') {
      return `${offer.worker_reward_amount} ${t('currency.dzd')}`;
    }
    return `${offer.worker_reward_amount}%`;
  };

  // Find applicable offers based on quantity
  const applicableOffers = offers.filter(offer => {
    const minQty = offer.min_quantity;
    const maxQty = offer.max_quantity;
    return quantity >= minQty && (maxQty === null || quantity <= maxQty);
  });

  const handleOfferClick = (offer: ProductOfferWithDetails) => {
    setSelectedOffer(offer);
    setIsDialogOpen(true);
  };

  if (isLoading || offers.length === 0) {
    return null;
  }

  return (
    <>
      <div className="space-y-2 mt-3">
        {offers.map((offer) => {
          const isApplicable = applicableOffers.includes(offer);
          
          return (
            <Button
              key={offer.id}
              variant={isApplicable ? "default" : "outline"}
              size="sm"
              className={`w-full justify-start gap-2 h-auto py-2 ${
                isApplicable 
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0' 
                  : 'border-dashed'
              }`}
              onClick={() => handleOfferClick(offer)}
            >
              <Sparkles className="w-4 h-4 flex-shrink-0" />
              <div className="flex-1 text-start">
                <div className="font-medium text-xs">
                  {isApplicable ? t('offers.offer_applied') : t('offers.available_offer')}
                </div>
                <div className="text-xs opacity-90">
                  {t('offers.buy')} {offer.min_quantity}+ → {getGiftText(offer)}
                </div>
              </div>
            </Button>
          );
        })}
      </div>

      {/* Offer Details Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md" dir={dir}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              {selectedOffer?.name}
            </DialogTitle>
          </DialogHeader>

          {selectedOffer && (
            <div className="space-y-4">
              {/* Product */}
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Package className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{selectedOffer.product?.name}</p>
                  <p className="text-xs text-muted-foreground">{t('offers.product')}</p>
                </div>
              </div>

              {/* Condition and Reward */}
              <div className="bg-secondary/50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('offers.condition')}</p>
                    <p className="font-bold text-lg">
                      {t('offers.buy')} {selectedOffer.min_quantity}
                      {selectedOffer.max_quantity ? `-${selectedOffer.max_quantity}` : '+'} {getUnitLabel(selectedOffer.min_quantity_unit || 'piece')}
                    </p>
                  </div>
                  <div className="text-2xl">→</div>
                  <div className="text-end">
                    <p className="text-sm text-muted-foreground">{t('offers.get')}</p>
                    <p className="font-bold text-lg text-emerald-600">
                      {getGiftText(selectedOffer)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Worker Reward */}
              {getWorkerRewardText(selectedOffer) && (
                <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <Users className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">{t('offers.your_reward')}</p>
                    <p className="font-bold text-blue-600">
                      {getWorkerRewardText(selectedOffer)}
                    </p>
                  </div>
                </div>
              )}

              {/* Date Range */}
              {(selectedOffer.start_date || selectedOffer.end_date) && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {selectedOffer.start_date && format(new Date(selectedOffer.start_date), 'dd MMM yyyy', { locale: dateLocale })}
                    {selectedOffer.start_date && selectedOffer.end_date && ' - '}
                    {selectedOffer.end_date && format(new Date(selectedOffer.end_date), 'dd MMM yyyy', { locale: dateLocale })}
                  </span>
                </div>
              )}

              {/* Description */}
              {selectedOffer.description && (
                <p className="text-sm text-muted-foreground border-t pt-3">
                  {selectedOffer.description}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProductOfferBadge;
