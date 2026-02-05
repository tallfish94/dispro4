import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gift, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { ProductOfferWithDetails } from '@/types/productOffer';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ar, fr, enUS } from 'date-fns/locale';

const OffersTicker: React.FC = () => {
  const { t, language, dir } = useLanguage();
  const navigate = useNavigate();
  const [offers, setOffers] = useState<ProductOfferWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
          gift_product:products!product_offers_gift_product_id_fkey(id, name)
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

  if (isLoading || offers.length === 0) {
    return null;
  }

  const getUnitLabel = (unit: string) => {
    return unit === 'box' ? t('offers.unit_box') : t('offers.unit_piece');
  };

  const formatOfferText = (offer: ProductOfferWithDetails) => {
    const productName = offer.product?.name || '';
    const giftUnitLabel = getUnitLabel(offer.gift_quantity_unit || 'piece');
    const conditionUnitLabel = getUnitLabel(offer.min_quantity_unit || 'piece');
    
    const giftText = offer.gift_type === 'same_product' 
      ? `${offer.gift_quantity} ${giftUnitLabel} ${t('common.free')}`
      : offer.gift_type === 'different_product' && offer.gift_product
        ? `${offer.gift_quantity} ${giftUnitLabel} ${offer.gift_product.name}`
        : `${offer.discount_percentage}% ${t('offers.discount')}`;
    
    const conditionText = offer.max_quantity 
      ? `${t('offers.buy')} ${offer.min_quantity}-${offer.max_quantity} ${conditionUnitLabel}`
      : `${t('offers.buy')} ${offer.min_quantity}+ ${conditionUnitLabel}`;

    const endDateText = offer.end_date 
      ? ` • ${t('offers.until')} ${format(new Date(offer.end_date), 'dd MMM', { locale: dateLocale })}`
      : '';

    return `🎁 ${productName}: ${conditionText} → ${giftText}${endDateText}`;
  };

  const tickerContent = offers.map(formatOfferText).join('   •   ');

  return (
    <div 
      className="bg-gradient-to-r from-primary via-primary/80 to-primary text-primary-foreground py-2 cursor-pointer overflow-hidden"
      onClick={() => navigate('/available-offers')}
      dir={dir}
    >
      <div className="relative flex items-center">
        <div className="absolute start-0 z-10 bg-gradient-to-e from-primary to-transparent w-8 h-full flex items-center justify-center">
          <Gift className="w-4 h-4" />
        </div>
        
        <div className="animate-marquee whitespace-nowrap px-10">
          <span className="text-sm font-medium">
            {tickerContent}   •   {tickerContent}
          </span>
        </div>
        
        <div className="absolute end-0 z-10 bg-gradient-to-s from-primary to-transparent w-8 h-full flex items-center justify-center">
          {dir === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </div>
    </div>
  );
};

export default OffersTicker;
