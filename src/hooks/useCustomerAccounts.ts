import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CustomerAccount, CustomerAccountStatus } from '@/types/customerAccount';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export const useCustomerAccounts = (status?: CustomerAccountStatus) => {
  return useQuery({
    queryKey: ['customer-accounts', status],
    queryFn: async () => {
      let query = supabase
        .from('customer_accounts')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (status) {
        query = query.eq('status', status);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as CustomerAccount[];
    },
  });
};

export const useApproveCustomerAccount = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { workerId } = useAuth();

  return useMutation({
    mutationFn: async ({ accountId, customerId }: { accountId: string; customerId?: string }) => {
      const { error } = await supabase
        .from('customer_accounts')
        .update({
          status: 'approved',
          approved_by: workerId,
          approved_at: new Date().toISOString(),
          customer_id: customerId || null,
        })
        .eq('id', accountId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-accounts'] });
      toast({
        title: 'تم التفعيل',
        description: 'تم تفعيل حساب التاجر بنجاح',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ',
        description: 'فشل تفعيل الحساب',
        variant: 'destructive',
      });
    },
  });
};

export const useRejectCustomerAccount = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ accountId, reason }: { accountId: string; reason: string }) => {
      const { error } = await supabase
        .from('customer_accounts')
        .update({
          status: 'rejected',
          rejection_reason: reason,
        })
        .eq('id', accountId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-accounts'] });
      toast({
        title: 'تم الرفض',
        description: 'تم رفض طلب التاجر',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ',
        description: 'فشل رفض الطلب',
        variant: 'destructive',
      });
    },
  });
};

export const useSuspendCustomerAccount = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (accountId: string) => {
      const { error } = await supabase
        .from('customer_accounts')
        .update({ status: 'suspended' })
        .eq('id', accountId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-accounts'] });
      toast({
        title: 'تم الإيقاف',
        description: 'تم إيقاف حساب التاجر',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ',
        description: 'فشل إيقاف الحساب',
        variant: 'destructive',
      });
    },
  });
};

export const useReactivateCustomerAccount = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { workerId } = useAuth();

  return useMutation({
    mutationFn: async (accountId: string) => {
      const { error } = await supabase
        .from('customer_accounts')
        .update({
          status: 'approved',
          approved_by: workerId,
          approved_at: new Date().toISOString(),
        })
        .eq('id', accountId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-accounts'] });
      toast({
        title: 'تم إعادة التفعيل',
        description: 'تم إعادة تفعيل حساب التاجر',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ',
        description: 'فشل إعادة التفعيل',
        variant: 'destructive',
      });
    },
  });
};
