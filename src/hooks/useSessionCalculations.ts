import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface SessionCalcParams {
  workerId: string;
  branchId?: string;
  periodStart: string;
  periodEnd: string;
}

export interface SessionCalculations {
  totalSales: number;
  cashReceived: number;
  newDebts: number;
  debtCollections: number;
  returns: number;
  expenses: number;
}

export const useSessionCalculations = (params: SessionCalcParams | null) => {
  return useQuery({
    queryKey: ['session-calculations', params],
    queryFn: async (): Promise<SessionCalculations> => {
      if (!params) return { totalSales: 0, cashReceived: 0, newDebts: 0, debtCollections: 0, returns: 0, expenses: 0 };

      const { workerId, periodStart, periodEnd } = params;

      // 1. Total sales (delivered orders in period)
      const { data: orders } = await supabase
        .from('orders')
        .select('total_amount, payment_status, partial_amount')
        .eq('assigned_worker_id', workerId)
        .eq('status', 'delivered')
        .gte('updated_at', periodStart)
        .lte('updated_at', periodEnd + 'T23:59:59');

      const totalSales = orders?.reduce((sum, o) => sum + Number(o.total_amount || 0), 0) || 0;

      // Cash received = full payments + partial amounts
      const cashReceived = orders?.reduce((sum, o) => {
        if (o.payment_status === 'cash') return sum + Number(o.total_amount || 0);
        if (o.payment_status === 'partial') return sum + Number(o.partial_amount || 0);
        return sum;
      }, 0) || 0;

      // 2. New debts created in period
      const { data: debts } = await supabase
        .from('customer_debts')
        .select('remaining_amount')
        .eq('worker_id', workerId)
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      const newDebts = debts?.reduce((sum, d) => sum + Number(d.remaining_amount || 0), 0) || 0;

      // 3. Debt collections in period
      const { data: payments } = await supabase
        .from('debt_payments')
        .select('amount')
        .eq('worker_id', workerId)
        .gte('collected_at', periodStart)
        .lte('collected_at', periodEnd + 'T23:59:59');

      const debtCollections = payments?.reduce((sum, p) => sum + Number(p.amount || 0), 0) || 0;

      // 4. Returns in period (with monetary value)
      const { data: returnMovements } = await supabase
        .from('stock_movements')
        .select('quantity, product_id, product:products(price_gros)')
        .eq('worker_id', workerId)
        .eq('movement_type', 'return')
        .eq('status', 'approved')
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      const returns = returnMovements?.reduce((sum, r) => {
        const price = Number((r as any).product?.price_gros || 0);
        return sum + (Number(r.quantity || 0) * price);
      }, 0) || 0;

      // 5. Expenses in period
      const { data: expenseData } = await supabase
        .from('expenses')
        .select('amount')
        .eq('worker_id', workerId)
        .in('status', ['approved', 'pending'])
        .gte('expense_date', periodStart)
        .lte('expense_date', periodEnd);

      const expenses = expenseData?.reduce((sum, e) => sum + Number(e.amount || 0), 0) || 0;

      return { totalSales, cashReceived, newDebts, debtCollections, returns, expenses };
    },
    enabled: !!params,
  });
};
