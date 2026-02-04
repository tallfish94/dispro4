import React, { forwardRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { OrderWithDetails, Product } from '@/types/database';
import { format } from 'date-fns';
import logoImage from '@/assets/logo.png';

interface OrderItemWithProduct {
  order_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

interface OrdersPrintViewProps {
  orders: OrderWithDetails[];
  orderItems: Map<string, OrderItemWithProduct[]>;
  products: Product[];
  title?: string;
  dateRange?: string;
  isVisible?: boolean;
}

const OrdersPrintView = forwardRef<HTMLDivElement, OrdersPrintViewProps>(
  ({ orders, orderItems, products, title = 'قائمة الطلبات', dateRange, isVisible = false }, ref) => {
    const [container, setContainer] = useState<HTMLDivElement | null>(null);

    useEffect(() => {
      // Create container directly in body for printing
      const div = document.createElement('div');
      div.id = 'print-portal';
      document.body.appendChild(div);
      setContainer(div);
      
      return () => {
        document.body.removeChild(div);
      };
    }, []);

    // Build filter criteria text
    const getFilterCriteria = () => {
      const criteria: string[] = [];
      
      if (dateRange) {
        criteria.push(`الفترة: ${dateRange}`);
      }
      
      return criteria;
    };

    const filterCriteria = getFilterCriteria();

    // Get quantity for a specific order and product
    const getQuantity = (orderId: string, productId: string): number => {
      const items = orderItems.get(orderId);
      if (!items) return 0;
      const item = items.find(i => i.product_id === productId);
      return item?.quantity || 0;
    };

    // Calculate totals for each product
    const productTotals = products.reduce((acc, product) => {
      acc[product.id] = orders.reduce((sum, order) => {
        return sum + getQuantity(order.id, product.id);
      }, 0);
      return acc;
    }, {} as Record<string, number>);

    // Generate empty rows to fill the page
    const minRows = 20;
    const emptyRowsCount = Math.max(0, minRows - orders.length);

    const content = (
      <div 
        ref={ref} 
        className="print-container" 
        dir="rtl" 
        style={{ 
          display: isVisible ? 'block' : 'none',
          position: 'relative',
          minHeight: '100vh'
        }}
      >
        {/* Watermark - absolutely positioned in center of container */}
        <div style={{
          position: 'absolute',
          top: '45%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 0,
          opacity: 0.2,
          pointerEvents: 'none'
        }}>
          <img src={logoImage} alt="" style={{ width: '280px', height: 'auto' }} />
        </div>

        {/* Header with Logo */}
        <div className="print-header-with-logo" style={{ position: 'relative', zIndex: 1 }}>
          <div className="print-logo">
            <img src={logoImage} alt="Laser Food" />
          </div>
          <div className="print-title-section">
            <h1>{title}</h1>
            {filterCriteria.length > 0 && (
              <p style={{ fontSize: '11pt', fontWeight: 600, marginTop: '5px' }}>
                {filterCriteria.join('  |  ')}
              </p>
            )}
          </div>
          <div className="print-logo">
            <img src={logoImage} alt="Laser Food" />
          </div>
        </div>

        {/* Main Table - Word-like style */}
        <table className="word-table" style={{ position: 'relative', zIndex: 1 }}>
          <thead>
            <tr>
              <th style={{ width: '35px' }}>الرقم</th>
              <th>العميل</th>
              <th style={{ width: '100px' }}>الهاتف</th>
              <th>العنوان</th>
              {products.map((product) => (
                <th key={product.id} style={{ width: '60px' }}>{product.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((order, index) => (
              <tr key={order.id}>
                <td className="center">{index + 1}</td>
                <td>{order.customer?.name || ''}</td>
                <td className="ltr-text">{order.customer?.phone || ''}</td>
                <td className="small-text">{order.customer?.address || ''}</td>
                {products.map((product) => {
                  const qty = getQuantity(order.id, product.id);
                  return (
                    <td key={product.id} className="center bold">
                      {qty > 0 ? qty : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
            
            {/* Empty rows to fill the page */}
            {Array.from({ length: emptyRowsCount }).map((_, index) => (
              <tr key={`empty-${index}`}>
                <td className="center">&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                {products.map((product) => (
                  <td key={product.id}>&nbsp;</td>
                ))}
              </tr>
            ))}
            
            {/* Totals row */}
            <tr className="totals-row">
              <td colSpan={4} className="totals-label">المجموع</td>
              {products.map((product) => (
                <td key={product.id} className="center bold">
                  {productTotals[product.id] > 0 ? productTotals[product.id] : ''}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Footer */}
        <div className="print-footer">
          <span>تاريخ الطباعة: {format(new Date(), 'dd/MM/yyyy HH:mm')}</span>
          <span>Laser Food</span>
        </div>
      </div>
    );

    // Render directly into body using portal
    if (!container) return null;
    return createPortal(content, container);
  }
);

OrdersPrintView.displayName = 'OrdersPrintView';

export default OrdersPrintView;
