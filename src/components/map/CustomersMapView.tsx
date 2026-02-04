import React, { useEffect, useRef, useState } from 'react';
import { Customer } from '@/types/database';
import { Loader2, MapPin, Users } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icon
const createCustomIcon = (color: string = '#3b82f6') => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background-color: ${color};
      width: 24px;
      height: 24px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 2px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -24],
  });
};

interface CustomersMapViewProps {
  customers: Customer[];
  onCustomerClick?: (customer: Customer) => void;
}

const CustomersMapView: React.FC<CustomersMapViewProps> = ({
  customers,
  onCustomerClick,
}) => {
  const { t } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter customers with valid coordinates
  const customersWithLocation = customers.filter(
    (c) => c.latitude && c.longitude
  );

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Clean up existing map
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    // Default center (Algeria)
    let center: L.LatLngExpression = [28.0339, 1.6596];
    let zoom = 5;

    // If we have customers with locations, center on them
    if (customersWithLocation.length > 0) {
      const bounds = L.latLngBounds(
        customersWithLocation.map((c) => [c.latitude!, c.longitude!])
      );
      center = bounds.getCenter();
      zoom = 10;
    }

    const map = L.map(mapContainerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapRef.current = map;

    // Add markers for each customer
    markersRef.current = [];
    customersWithLocation.forEach((customer) => {
      const marker = L.marker([customer.latitude!, customer.longitude!], {
        icon: createCustomIcon('#3b82f6'),
      }).addTo(map);

      // Create popup content
      const popupContent = `
        <div style="text-align: right; direction: rtl; min-width: 150px;">
          <strong style="font-size: 14px;">${customer.name}</strong>
          ${customer.phone ? `<br/><span style="color: #666;">📞 ${customer.phone}</span>` : ''}
          ${customer.wilaya ? `<br/><span style="color: #666;">📍 ${customer.wilaya}</span>` : ''}
          ${customer.address ? `<br/><span style="color: #888; font-size: 12px;">${customer.address}</span>` : ''}
        </div>
      `;

      marker.bindPopup(popupContent);

      marker.on('click', () => {
        if (onCustomerClick) {
          onCustomerClick(customer);
        }
      });

      markersRef.current.push(marker);
    });

    // Fit bounds if we have multiple customers
    if (customersWithLocation.length > 1) {
      const bounds = L.latLngBounds(
        customersWithLocation.map((c) => [c.latitude!, c.longitude!])
      );
      map.fitBounds(bounds, { padding: [30, 30] });
    }

    setIsLoading(false);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [customersWithLocation.length]);

  if (customers.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4 text-primary" />
          <span>خريطة المواقع</span>
        </div>
        <div className="flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
          <Users className="w-3 h-3" />
          <span>{customersWithLocation.length} موقع</span>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative h-48 rounded-lg overflow-hidden border shadow-sm">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted z-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* No locations message */}
        {customersWithLocation.length === 0 && !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/50">
            <div className="text-center text-muted-foreground text-sm">
              <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>لا توجد مواقع محددة للعملاء</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomersMapView;
