import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PromoWithDetails } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Package, Calendar, User, Loader2, Search } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';

const MyPromos: React.FC = () => {
  const { workerId } = useAuth();
  const [promos, setPromos] = useState<PromoWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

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
    } catch (error) {
      console.error('Error fetching promos:', error);
      toast.error('فشل تحميل العروض');
    } finally {
      setIsLoading(false);
    }
  };

  // Filter promos based on search query
  const filteredPromos = useMemo(() => {
    if (!searchQuery.trim()) return promos;
    
    const query = searchQuery.toLowerCase();
    return promos.filter((promo) => 
      promo.customer?.name?.toLowerCase().includes(query) ||
      promo.product?.name?.toLowerCase().includes(query) ||
      promo.customer?.wilaya?.toLowerCase().includes(query) ||
      promo.notes?.toLowerCase().includes(query)
    );
  }, [promos, searchQuery]);

  // Calculate totals based on filtered results
  const totalVente = useMemo(() => 
    filteredPromos.reduce((sum, p) => sum + p.vente_quantity, 0), 
    [filteredPromos]
  );
  
  const totalGratuite = useMemo(() => 
    filteredPromos.reduce((sum, p) => sum + p.gratuite_quantity, 0), 
    [filteredPromos]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-gradient-to-l from-primary to-primary/80 text-primary-foreground">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-primary-foreground/80 text-sm">المبيعات</p>
              <p className="text-3xl font-bold">{totalVente}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-l from-green-600 to-green-500 text-white">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-white/80 text-sm">المجاني</p>
              <p className="text-3xl font-bold">{totalGratuite}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="البحث عن عميل أو منتج..."
          className="pr-10 text-right"
        />
      </div>

      {/* Promos List */}
      <div>
        <h3 className="text-lg font-bold mb-3">سجل العروض ({filteredPromos.length})</h3>
        
        {filteredPromos.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{searchQuery ? 'لا توجد نتائج للبحث' : 'لا توجد عروض مسجلة'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPromos.map((promo) => (
              <Card key={promo.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded-md text-sm font-bold">
                          {promo.vente_quantity} مبيعات
                        </span>
                        {promo.gratuite_quantity > 0 && (
                          <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-sm font-bold">
                            {promo.gratuite_quantity} مجاني
                          </span>
                        )}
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
