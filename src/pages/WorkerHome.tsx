import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkerPermissions } from '@/hooks/usePermissions';
import ProductGrid from '@/components/promo/ProductGrid';
import AddPromoDialog from '@/components/promo/AddPromoDialog';
import { toast } from 'sonner';
import { ShoppingCart, Gift, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const WorkerHome: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: permissions = [], isLoading: permissionsLoading } = useWorkerPermissions();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showPromoDialog, setShowPromoDialog] = useState(false);

  // Check permissions
  const hasPromoAccess = permissions.some(p => 
    ['view_promos', 'create_promos', 'page_promos'].includes(p.permission_code)
  );
  const hasOrdersAccess = permissions.some(p => 
    ['view_orders', 'create_orders', 'page_orders'].includes(p.permission_code)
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
      toast.error('فشل تحميل المنتجات');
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
    if (permissionsLoading) return 'جاري التحميل...';
    if (hasPromoAccess) {
      return 'اختر المنتج لتسجيل برومو جديد';
    }
    if (hasOrdersAccess) {
      return 'يمكنك إدارة الطلبيات من صفحة الطلبيات';
    }
    return 'مرحباً بك في النظام';
  };

  // Loading skeleton for permissions
  if (permissionsLoading) {
    return (
      <div className="pb-4">
        {/* Welcome Section */}
        <div className="bg-gradient-to-l from-primary to-primary/80 text-primary-foreground p-6">
          <h2 className="text-xl font-bold mb-1">مرحباً {user?.full_name} 👋</h2>
          <p className="text-primary-foreground/80 text-sm">جاري تحميل الصلاحيات...</p>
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
        <h2 className="text-xl font-bold mb-1">مرحباً {user?.full_name} 👋</h2>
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
              <h3 className="text-lg font-bold">المنتجات</h3>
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
      ) : hasOrdersAccess ? (
        /* Quick Actions for Sales Rep */
        <div className="p-4 space-y-4">
          <h3 className="text-lg font-bold">الإجراءات السريعة</h3>
          <div className="grid grid-cols-1 gap-3">
            <Button 
              onClick={() => navigate('/orders')}
              className="h-24 flex flex-col items-center justify-center gap-2"
              size="lg"
            >
              <ShoppingCart className="w-8 h-8" />
              <span className="text-lg">إدارة الطلبيات</span>
            </Button>
            <Button 
              onClick={() => navigate('/my-promos')}
              className="h-24 flex flex-col items-center justify-center gap-2 bg-secondary hover:bg-secondary/90"
              variant="secondary"
              size="lg"
            >
              <Gift className="w-8 h-8" />
              <span className="text-lg">إضافة عرض جديد</span>
            </Button>
          </div>
        </div>
      ) : (
        /* No specific permissions */
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Gift className="w-12 h-12 mb-3 opacity-50" />
          <p className="text-lg font-medium">لا توجد صلاحيات محددة</p>
          <p className="text-sm">تواصل مع المدير لتفعيل صلاحياتك</p>
        </div>
      )}
    </div>
  );
};

export default WorkerHome;
