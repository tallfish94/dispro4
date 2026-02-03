-- Allow workers to delete customers they created or from their branch
CREATE POLICY "Workers can delete their customers" 
ON public.customers 
FOR DELETE 
USING (
  is_admin() OR 
  (is_worker() AND created_by = get_worker_id()) OR
  (is_branch_admin() AND branch_id IN (
    SELECT b.id FROM public.branches b 
    WHERE b.admin_id = get_worker_id()
  ))
);