import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ProductOffer, ProductOfferWithDetails } from '@/types/productOffer';
import { toast } from 'sonner';

export const useProductOffers = () => {
  const [offers, setOffers] = useState<ProductOfferWithDetails[]>([]);
  const [activeOffers, setActiveOffers] = useState<ProductOfferWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOffers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('product_offers')
        .select(`
          *,
          product:products!product_offers_product_id_fkey(id, name),
          gift_product:products!product_offers_gift_product_id_fkey(id, name),
          branch:branches(id, name)
        `)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOffers(data || []);
    } catch (error) {
      console.error('Error fetching offers:', error);
      toast.error('فشل تحميل العروض');
    } finally {
      setIsLoading(false);
    }
  };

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
      setActiveOffers(data || []);
    } catch (error) {
      console.error('Error fetching active offers:', error);
    }
  };

  const createOffer = async (offer: Omit<ProductOffer, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('product_offers')
        .insert(offer)
        .select()
        .single();

      if (error) throw error;
      toast.success('تم إنشاء العرض بنجاح');
      await fetchOffers();
      return data;
    } catch (error: any) {
      console.error('Error creating offer:', error);
      toast.error(error.message || 'فشل إنشاء العرض');
      throw error;
    }
  };

  const updateOffer = async (id: string, updates: Partial<ProductOffer>) => {
    try {
      const { error } = await supabase
        .from('product_offers')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      toast.success('تم تحديث العرض بنجاح');
      await fetchOffers();
    } catch (error: any) {
      console.error('Error updating offer:', error);
      toast.error(error.message || 'فشل تحديث العرض');
      throw error;
    }
  };

  const deleteOffer = async (id: string) => {
    try {
      const { error } = await supabase
        .from('product_offers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('تم حذف العرض بنجاح');
      await fetchOffers();
    } catch (error: any) {
      console.error('Error deleting offer:', error);
      toast.error(error.message || 'فشل حذف العرض');
      throw error;
    }
  };

  const toggleOfferStatus = async (id: string, isActive: boolean) => {
    await updateOffer(id, { is_active: isActive });
  };

  useEffect(() => {
    fetchOffers();
    fetchActiveOffers();
  }, []);

  return {
    offers,
    activeOffers,
    isLoading,
    fetchOffers,
    fetchActiveOffers,
    createOffer,
    updateOffer,
    deleteOffer,
    toggleOfferStatus,
  };
};
