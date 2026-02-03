export type AppRole = 'admin' | 'worker' | 'supervisor' | 'branch_admin';

export interface Branch {
  id: string;
  name: string;
  wilaya: string;
  address: string | null;
  admin_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Worker {
  id: string;
  username: string;
  full_name: string;
  role: AppRole;
  is_active: boolean;
  branch_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  wilaya: string | null;
  branch_id: string | null;
  created_at: string;
  created_by: string | null;
}

export interface Product {
  id: string;
  name: string;
  pieces_per_box: number;
  is_active: boolean;
  created_at: string;
  created_by: string | null;
}

export interface Promo {
  id: string;
  worker_id: string;
  customer_id: string;
  product_id: string;
  vente_quantity: number;
  gratuite_quantity: number;
  has_bonus: boolean | null;
  bonus_amount: number | null;
  promo_date: string;
  notes: string | null;
  created_at: string;
}

export interface PromoWithDetails extends Promo {
  customer?: Customer;
  product?: Product;
  worker?: Worker;
}

export interface UserRole {
  id: string;
  user_id: string;
  worker_id: string | null;
  role: AppRole;
}

export interface AuthState {
  user: Worker | null;
  role: AppRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}
