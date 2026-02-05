import React, { useState, useEffect } from 'react';
import { Bell, Gift, Package, Calendar, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/contexts/LanguageContext';
import { ProductOfferWithDetails } from '@/types/productOffer';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ar, fr, enUS } from 'date-fns/locale';

const OffersNotification: React.FC = () => {
  const { t, language, dir } = useLanguage();
  const [offers, setOffers] = useState<ProductOfferWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<ProductOfferWithDetails | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const dateLocale = language === 'ar' ? ar : language === 'fr' ? fr : enUS;

  useEffect(() => {
    fetchActiveOffers();
  }, []);

  const fetchActiveOffers = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('product_offers')
        .select(`
          *,
          product:products!product_offers_product_id_fkey(id, name),
          gift_product:products!product_offers_gift_product_id_fkey(id, name),
          branch:branches(id, name)
        `)
        .eq('is_active', true)
        .or(`start_date.is.null,start_date.lte.${today}`)
        .or(`end_date.is.null,end_date.gte.${today}`)
        .order('priority', { ascending: false });

      if (error) throw error;
      setOffers(data || []);
    } catch (error) {
      console.error('Error fetching offers:', error);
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

  const handleOfferClick = (offer: ProductOfferWithDetails) => {
    setSelectedOffer(offer);
    setIsPopoverOpen(false);
    setIsDialogOpen(true);
  };

  const getDaysRemaining = (endDate: string | null) => {
    if (!endDate) return null;
    const end = new Date(endDate);
    const today = new Date();
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <>
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-5 h-5" />
            {offers.length > 0 && (
              <Badge 
                className="absolute -top-1 -end-1 h-5 min-w-5 flex items-center justify-center p-0 text-xs bg-primary text-primary-foreground"
              >
                {offers.length}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-80 p-0" 
          align="end"
          dir={dir}
        >
          <div className="p-3 border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              <span className="font-semibold">{t('offers.available')}</span>
              <Badge variant="secondary" className="ms-auto">
                {offers.length}
              </Badge>
            </div>
          </div>
          
          <ScrollArea className="max-h-80">
            {isLoading ? (
              <div className="p-4 text-center text-muted-foreground">
                {t('common.loading')}
              </div>
            ) : offers.length === 0 ? (
              <div className="p-6 text-center">
                <Gift className="w-10 h-10 mx-auto mb-2 text-muted-foreground opacity-50" />
                <p className="text-sm text-muted-foreground">{t('offers.no_active_offers')}</p>
              </div>
            ) : (
              <div className="divide-y">
                {offers.map((offer) => {
                  const daysRemaining = getDaysRemaining(offer.end_date);
                  const isEndingSoon = daysRemaining !== null && daysRemaining <= 3;

                  return (
                    <button
                      key={offer.id}
                      className="w-full p-3 text-start hover:bg-muted/50 transition-colors"
                      onClick={() => handleOfferClick(offer)}
                    >
                      <div className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Gift className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{offer.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {offer.product?.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {t('offers.buy')} {offer.min_quantity}+
                            </Badge>
                            {isEndingSoon && (
                              <Badge variant="destructive" className="text-xs">
                                {daysRemaining === 0 
                                  ? t('offers.ends_today')
                                  : `${daysRemaining} ${t('offers.days_left')}`}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </PopoverContent>
      </Popover>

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

export default OffersNotification;
