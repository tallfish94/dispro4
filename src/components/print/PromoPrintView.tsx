import React, { forwardRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { PromoWithDetails } from '@/types/database';
import { format } from 'date-fns';

interface PromoPrintViewProps {
  promos: PromoWithDetails[];
  title?: string;
  workerName?: string;
  dateRange?: string;
  isVisible?: boolean;
}

const PromoPrintView = forwardRef<HTMLDivElement, PromoPrintViewProps>(
  ({ promos, title = 'سجل البرومو', workerName, dateRange, isVisible = false }, ref) => {
    const [container, setContainer] = useState<HTMLDivElement | null>(null);
    
    const totalVente = promos.reduce((sum, p) => sum + p.vente_quantity, 0);
    const totalGratuite = promos.reduce((sum, p) => sum + p.gratuite_quantity, 0);

    // Generate empty rows to fill the page
    const minRows = 20;
    const emptyRowsCount = Math.max(0, minRows - promos.length);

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

    const content = (
      <div 
        ref={ref} 
        className="print-container" 
        dir="rtl" 
        style={{ display: isVisible ? 'block' : 'none' }}
      >
        {/* Header - Title */}
        <div className="print-title-header">
          <h1>{title}</h1>
          <p>
            {workerName && workerName !== 'جميع العمال' && `العامل: ${workerName}`}
            {dateRange && ` | ${dateRange}`}
          </p>
        </div>

        {/* Main Table - Word-like style */}
        <table className="word-table">
          <thead>
            <tr>
              <th style={{ width: '35px' }}>الرقم</th>
              <th>الاسم</th>
              <th>العنوان</th>
              <th style={{ width: '70px' }}>الولاية</th>
              <th style={{ width: '100px' }}>الهاتف</th>
              <th>المنتج</th>
              <th style={{ width: '50px' }}>مبيعات</th>
              <th style={{ width: '50px' }}>مجاني</th>
              <th>العامل</th>
              <th style={{ width: '75px' }}>التاريخ</th>
            </tr>
          </thead>
          <tbody>
            {promos.map((promo, index) => (
              <tr key={promo.id}>
                <td className="center">{index + 1}</td>
                <td>{promo.customer?.name || ''}</td>
                <td className="small-text">{promo.customer?.address || ''}</td>
                <td>{promo.customer?.wilaya || ''}</td>
                <td className="ltr-text">{promo.customer?.phone || ''}</td>
                <td>{promo.product?.name || ''}</td>
                <td className="center bold">{promo.vente_quantity}</td>
                <td className="center bold">{promo.gratuite_quantity}</td>
                <td className="small-text">{promo.worker?.full_name || ''}</td>
                <td className="small-text">{format(new Date(promo.promo_date), 'dd/MM/yyyy')}</td>
              </tr>
            ))}
            
            {/* Empty rows to fill the page */}
            {Array.from({ length: emptyRowsCount }).map((_, index) => (
              <tr key={`empty-${index}`}>
                <td className="center">&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
              </tr>
            ))}
            
            {/* Totals row */}
            <tr className="totals-row">
              <td colSpan={6} className="totals-label">المجموع</td>
              <td className="center bold">{totalVente}</td>
              <td className="center bold">{totalGratuite}</td>
              <td colSpan={2}></td>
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

PromoPrintView.displayName = 'PromoPrintView';

export default PromoPrintView;