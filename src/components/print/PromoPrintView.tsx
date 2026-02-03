import React, { forwardRef } from 'react';
import { PromoWithDetails } from '@/types/database';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface PromoPrintViewProps {
  promos: PromoWithDetails[];
  title?: string;
  workerName?: string;
  dateRange?: string;
}

const PromoPrintView = forwardRef<HTMLDivElement, PromoPrintViewProps>(
  ({ promos, title = 'سجل البرومو', workerName, dateRange }, ref) => {
    const totalVente = promos.reduce((sum, p) => sum + p.vente_quantity, 0);
    const totalGratuite = promos.reduce((sum, p) => sum + p.gratuite_quantity, 0);
    const totalBonus = promos.reduce((sum, p) => sum + (p.bonus_amount || 0), 0);

    return (
      <div ref={ref} className="print-only hidden" dir="rtl" style={{ fontFamily: 'Cairo, sans-serif' }}>
        {/* Header */}
        <div className="print-header">
          <h1>{title}</h1>
          <p>
            {workerName && `العامل: ${workerName} | `}
            {dateRange && `الفترة: ${dateRange} | `}
            تاريخ الطباعة: {format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ar })}
          </p>
        </div>

        {/* Summary */}
        <div className="print-summary">
          <div className="print-summary-item">
            <span className="label">إجمالي العمليات</span>
            <span className="value">{promos.length}</span>
          </div>
          <div className="print-summary-item">
            <span className="label">إجمالي المبيعات</span>
            <span className="value" style={{ color: '#dc2626' }}>{totalVente}</span>
          </div>
          <div className="print-summary-item">
            <span className="label">إجمالي المجاني</span>
            <span className="value" style={{ color: '#16a34a' }}>{totalGratuite}</span>
          </div>
          {totalBonus > 0 && (
            <div className="print-summary-item">
              <span className="label">إجمالي البونص</span>
              <span className="value" style={{ color: '#d97706' }}>{totalBonus} دج</span>
            </div>
          )}
        </div>

        {/* Table */}
        <table className="print-table">
          <thead>
            <tr>
              <th style={{ width: '30px' }}>#</th>
              <th>اسم العميل</th>
              <th>العنوان</th>
              <th>الولاية</th>
              <th>الهاتف</th>
              <th>المنتج</th>
              <th style={{ width: '50px', textAlign: 'center' }}>مبيعات</th>
              <th style={{ width: '50px', textAlign: 'center' }}>مجاني</th>
              <th>العامل</th>
              <th style={{ width: '80px' }}>التاريخ</th>
              <th>ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {promos.map((promo, index) => (
              <tr key={promo.id}>
                <td style={{ textAlign: 'center' }}>{index + 1}</td>
                <td>{promo.customer?.name || '-'}</td>
                <td style={{ fontSize: '9pt' }}>{promo.customer?.address || '-'}</td>
                <td>{promo.customer?.wilaya || '-'}</td>
                <td dir="ltr" style={{ textAlign: 'left' }}>{promo.customer?.phone || '-'}</td>
                <td>{promo.product?.name || '-'}</td>
                <td style={{ textAlign: 'center', fontWeight: 'bold', color: '#dc2626' }}>
                  {promo.vente_quantity}
                </td>
                <td style={{ textAlign: 'center', fontWeight: 'bold', color: '#16a34a' }}>
                  {promo.gratuite_quantity}
                </td>
                <td>{promo.worker?.full_name || '-'}</td>
                <td>{format(new Date(promo.promo_date), 'dd/MM/yyyy', { locale: ar })}</td>
                <td style={{ fontSize: '8pt' }}>{promo.notes || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer */}
        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '9pt', color: '#666' }}>
          <p>تم إنشاء هذا التقرير بواسطة نظام Laser Food</p>
        </div>
      </div>
    );
  }
);

PromoPrintView.displayName = 'PromoPrintView';

export default PromoPrintView;
