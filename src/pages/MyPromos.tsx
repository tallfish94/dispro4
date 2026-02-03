import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PromoWithDetails } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Package, Calendar, User, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';

const MyPromos: React.FC = () => {
  const { workerId } = useAuth();
  const [promos, setPromos] = useState<PromoWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalQuantity, setTotalQuantity] = useState(0);

  useEffect(() => {
    if (workerId) {
      fetchPromos();
    }
  }, [workerId]);

  const fetchPromos = async () => {
    try {
      const { data, error } = await supabase
        .from('promos')
        .select(`
          *,
          customer:customers(*),
          product:products(*)
        `)
        .eq('worker_id', workerId)
        .order('promo_date', { ascending: false });

      if (error) throw error;

      const promosData = data || [];
      setPromos(promosData as PromoWithDetails[]);
      setTotalQuantity(promosData.reduce((sum, p) => sum + p.quantity, 0));
    } catch (error) {
      console.error('Error fetching promos:', error);
      toast.error('فشل تحميل العروض');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Stats Card */}
      <Card className="bg-gradient-to-l from-primary to-primary/80 text-primary-foreground">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-foreground/80 text-sm">إجمالي العلب</p>
              <p className="text-4xl font-bold">{totalQuantity}</p>
            </div>
            <div className="w-16 h-16 rounded-full bg-primary-foreground/20 flex items-center justify-center">
              <Package className="w-8 h-8" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Promos List */}
      <div>
        <h3 className="text-lg font-bold mb-3">سجل العروض</h3>
        
        {promos.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>لا توجد عروض مسجلة</p>
          </div>
        ) : (
          <div className="space-y-3">
            {promos.map((promo) => (
              <Card key={promo.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded-md text-sm font-bold">
                          {promo.quantity} علبة
                        </span>
                        <span className="font-bold">{promo.product?.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="w-4 h-4" />
                        <span>{promo.customer?.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {format(new Date(promo.promo_date), 'dd MMM yyyy - HH:mm', { locale: ar })}
                        </span>
                      </div>
                      {promo.notes && (
                        <p className="text-sm text-muted-foreground mt-2 bg-muted/50 p-2 rounded">
                          {promo.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyPromos;
