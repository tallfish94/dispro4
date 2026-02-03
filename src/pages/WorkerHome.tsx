import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import ProductGrid from '@/components/promo/ProductGrid';
import AddPromoDialog from '@/components/promo/AddPromoDialog';
import { toast } from 'sonner';

const WorkerHome: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showPromoDialog, setShowPromoDialog] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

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

  return (
    <div className="pb-4">
      {/* Welcome Section */}
      <div className="bg-gradient-to-l from-primary to-primary/80 text-primary-foreground p-6">
        <h2 className="text-xl font-bold mb-1">مرحباً {user?.full_name} 👋</h2>
        <p className="text-primary-foreground/80 text-sm">
          اختر المنتج لتسجيل برومو جديد
        </p>
      </div>

      {/* Products Section */}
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
    </div>
  );
};

export default WorkerHome;
