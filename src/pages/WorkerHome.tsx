import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useWorkerPermissions } from '@/hooks/usePermissions';
import ProductGrid from '@/components/promo/ProductGrid';
import AddPromoDialog from '@/components/promo/AddPromoDialog';
import DirectSaleDialog from '@/components/warehouse/DirectSaleDialog';
import { toast } from 'sonner';
import { ShoppingCart, Gift, Loader2, ShoppingBag, Truck, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const WorkerHome: React.FC = () => {
  const { user, workerId } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { data: permissions = [], isLoading: permissionsLoading } = useWorkerPermissions();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showPromoDialog, setShowPromoDialog] = useState(false);
  const [showDirectSaleDialog, setShowDirectSaleDialog] = useState(false);

  const { data: stockItems } = useQuery({
    queryKey: ['my-worker-stock', workerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('worker_stock')
        .select('*, product:products(*)')
        .eq('worker_id', workerId!)
        .gt('quantity', 0);
      if (error) throw error;
      return data;
    },
    enabled: !!workerId,
  });

  // Check permissions
  const hasPromoAccess = permissions.some(p => 
    ['view_promos', 'create_promos', 'page_promos'].includes(p.permission_code)
  );
  const hasOrdersAccess = permissions.some(p => 
    ['view_orders', 'create_orders', 'page_orders'].includes(p.permission_code)
  );
  const hasDeliveryAccess = permissions.some(p => 
    ['view_assigned_orders', 'update_order_status'].includes(p.permission_code)
  );

  useEffect(() => {
    if (!permissionsLoading && hasPromoAccess) {
      fetchProducts();
    } else if (!permissionsLoading) {
      setIsLoading(false);
    }
  }, [hasPromoAccess, permissionsLoading]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error(t('products.loading_failed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setShowPromoDialog(true);
  };

  // Determine welcome message based on permissions
  const getWelcomeMessage = () => {
    if (permissionsLoading) return t('common.loading_permissions');
    if (hasPromoAccess) {
      return t('products.choose');
    }
    if (hasOrdersAccess) {
      return t('orders.manage');
    }
    return t('common.welcome');
  };

  // Loading skeleton for permissions
  if (permissionsLoading) {
    return (
      <div className="pb-4">
        {/* Welcome Section */}
        <div className="bg-gradient-to-l from-primary to-primary/80 text-primary-foreground p-6">
          <h2 className="text-xl font-bold mb-1">{t('common.welcome')} {user?.full_name} 👋</h2>
          <p className="text-primary-foreground/80 text-sm">{t('common.loading_permissions')}</p>
        </div>

        {/* Loading Skeleton */}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
          <div className="grid grid-cols-1 gap-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-4">
      {/* Welcome Section */}
      <div className="bg-gradient-to-l from-primary to-primary/80 text-primary-foreground p-6">
        <h2 className="text-xl font-bold mb-1">{t('common.welcome')} {user?.full_name} 👋</h2>
        <p className="text-primary-foreground/80 text-sm">
          {getWelcomeMessage()}
        </p>
      </div>

      {/* Content based on permissions */}
      {hasPromoAccess ? (
        <>
          {/* Products Section for Promo */}
          <div className="mt-4">
            <div className="px-4 mb-2">
              <h3 className="text-lg font-bold">{t('products.list')}</h3>
            </div>
            <ProductGrid
              products={products}
              onProductSelect={handleProductSelect}
              isLoading={isLoading}
            />
          </div>

          {/* Add Promo Dialog */}
          <AddPromoDialog
            open={showPromoDialog}
            onOpenChange={setShowPromoDialog}
            product={selectedProduct}
            onSuccess={() => {
              // Optionally refresh data
            }}
          />
        </>
      ) : (hasOrdersAccess || hasDeliveryAccess) ? (
        <div className="p-4 space-y-5">
          <h3 className="text-lg font-bold">{t('common.quick_actions')}</h3>
          
          {hasDeliveryAccess && (
            <div className="grid grid-cols-2 gap-3">
              {/* Main delivery button - full width */}
              <button
                onClick={() => navigate('/my-deliveries')}
                className="col-span-2 relative overflow-hidden rounded-2xl bg-gradient-to-l from-primary to-primary/85 text-primary-foreground p-5 flex items-center gap-4 shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98] group"
              >
                <div className="bg-primary-foreground/20 rounded-xl p-3 group-hover:scale-110 transition-transform duration-300">
                  <Truck className="w-7 h-7" />
                </div>
                <div className="text-right flex-1">
                  <span className="text-lg font-bold block">{t('deliveries.title')}</span>
                  <span className="text-xs text-primary-foreground/70">{t('deliveries.manage_deliveries')}</span>
                </div>
              </button>

              {/* Direct sale button */}
              <button
                onClick={() => setShowDirectSaleDialog(true)}
                className="relative overflow-hidden rounded-2xl bg-secondary text-secondary-foreground p-4 flex flex-col items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.97] group min-h-[120px]"
              >
                <div className="bg-primary/20 rounded-xl p-3 group-hover:scale-110 transition-transform duration-300">
                  <ShoppingBag className="w-6 h-6 text-primary" />
                </div>
                <span className="text-sm font-bold">{t('stock.direct_sale')}</span>
              </button>

              {/* My stock button */}
              <button
                onClick={() => navigate('/my-stock')}
                className="relative overflow-hidden rounded-2xl border-2 border-border bg-card text-card-foreground p-4 flex flex-col items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.97] group min-h-[120px]"
              >
                <div className="bg-muted rounded-xl p-3 group-hover:scale-110 transition-transform duration-300">
                  <Package className="w-6 h-6 text-foreground" />
                </div>
                <span className="text-sm font-bold">{t('stock.my_stock')}</span>
              </button>
            </div>
          )}

          {hasOrdersAccess && (
            <div className={`grid ${hasDeliveryAccess ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
              <button
                onClick={() => navigate('/orders')}
                className={`${hasDeliveryAccess ? '' : 'col-span-1'} relative overflow-hidden rounded-2xl bg-gradient-to-l from-primary to-primary/85 text-primary-foreground p-5 flex items-center gap-4 shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98] group`}
              >
                <div className="bg-primary-foreground/20 rounded-xl p-3 group-hover:scale-110 transition-transform duration-300">
                  <ShoppingCart className="w-7 h-7" />
                </div>
                <div className="text-right flex-1">
                  <span className="text-lg font-bold block">{t('orders.manage')}</span>
                </div>
              </button>
              {!hasDeliveryAccess && (
                <button
                  onClick={() => navigate('/my-promos')}
                  className="relative overflow-hidden rounded-2xl bg-secondary text-secondary-foreground p-5 flex items-center gap-4 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.98] group"
                >
                  <div className="bg-primary/20 rounded-xl p-3 group-hover:scale-110 transition-transform duration-300">
                    <Gift className="w-7 h-7 text-primary" />
                  </div>
                  <div className="text-right flex-1">
                    <span className="text-lg font-bold block">{t('promos.add_new')}</span>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* No specific permissions */
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Gift className="w-12 h-12 mb-3 opacity-50" />
          <p className="text-lg font-medium">{t('common.no_permissions')}</p>
          <p className="text-sm">{t('common.contact_admin')}</p>
        </div>
      )}

      <DirectSaleDialog
        open={showDirectSaleDialog}
        onOpenChange={setShowDirectSaleDialog}
        stockItems={(stockItems || []).map(s => ({
          id: s.id,
          product_id: s.product_id,
          quantity: s.quantity,
          product: (s as any).product,
        }))}
      />
    </div>
  );
};

export default WorkerHome;
