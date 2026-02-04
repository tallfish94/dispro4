import React, { useState, useEffect } from 'react';
import { Customer } from '@/types/database';
import { Loader2 } from 'lucide-react';

interface LazyCustomersMapViewProps {
  customers: Customer[];
  onCustomerClick?: (customer: Customer) => void;
}

const LazyCustomersMapView: React.FC<LazyCustomersMapViewProps> = (props) => {
  const [CustomersMapView, setCustomersMapView] = useState<React.ComponentType<LazyCustomersMapViewProps> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    import('./CustomersMapView').then((module) => {
      if (mounted) {
        setCustomersMapView(() => module.default);
        setIsLoading(false);
      }
    }).catch((error) => {
      console.error('Error loading CustomersMapView:', error);
      if (mounted) {
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  if (isLoading || !CustomersMapView) {
    return (
      <div className="h-48 flex items-center justify-center bg-muted rounded-lg">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return <CustomersMapView {...props} />;
};

export default LazyCustomersMapView;
