export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at">;
        Update: Partial<Omit<Profile, "id">>;
      };
      products: {
        Row: Product;
        Insert: Omit<Product, "id" | "created_at">;
        Update: Partial<Omit<Product, "id" | "created_at">>;
      };
      suppliers: {
        Row: Supplier;
        Insert: Omit<Supplier, "id" | "created_at">;
        Update: Partial<Omit<Supplier, "id" | "created_at">>;
      };
      stock_movements: {
        Row: StockMovement;
        Insert: Omit<StockMovement, "id" | "created_at">;
        Update: Partial<Omit<StockMovement, "id" | "created_at">>;
      };
      sales: {
        Row: Sale;
        Insert: Omit<Sale, "id" | "created_at">;
        Update: Partial<Omit<Sale, "id" | "created_at">>;
      };
      sale_items: {
        Row: SaleItem;
        Insert: Omit<SaleItem, "id" | "created_at">;
        Update: Partial<Omit<SaleItem, "id" | "created_at">>;
      };
      system_settings: {
        Row: SystemSetting;
        Insert: Omit<SystemSetting, "id" | "updated_at">;
        Update: Partial<Omit<SystemSetting, "id">>;
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at">;
        Update: never;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: "admin" | "user";
      stock_movement_type: "purchase" | "sale" | "adjustment" | "loss" | "return";
      product_status: "active" | "inactive";
    };
  };
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "user";
  avatar_url: string | null;
  active: boolean;
  created_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  company_name: string | null;
  document: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string | null;
  supplier_id: string | null;
  image_url: string | null;
  cost_usd: number;
  markup: number;
  price_usd: number;
  stock_quantity: number;
  min_stock: number;
  status: "active" | "inactive";
  created_at: string;
  supplier?: Supplier;
}

export type StockMovementType = "purchase" | "sale" | "adjustment" | "loss" | "return";

export interface StockMovement {
  id: string;
  product_id: string;
  quantity: number;
  type: StockMovementType;
  user_id: string;
  notes: string | null;
  sale_id: string | null;
  created_at: string;
  product?: Product;
  profile?: Profile;
}

export interface Sale {
  id: string;
  sale_number: string;
  sale_date: string;
  seller_id: string;
  partner_id: string;
  client_name: string | null;
  exchange_rate: number;
  total_usd: number;
  total_brl: number;
  tax_rate: number;
  profit_split_a: number;
  partner_profit_usd: number;
  seller_profit_usd: number;
  notes: string | null;
  created_at: string;
  seller?: Profile;
  partner?: Profile;
  items?: SaleItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  quantity: number;
  unit_price_usd: number;
  cost_usd: number;
  total_usd: number;
  total_brl: number;
  profit_usd: number;
  created_at: string;
  product?: Product;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description: string | null;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  table_name: string;
  record_id: string | null;
  old_data: Json | null;
  new_data: Json | null;
  created_at: string;
  profile?: Profile;
}

export interface DashboardStats {
  total_revenue_usd: number;
  monthly_revenue_usd: number;
  annual_revenue_usd: number;
  total_profit_usd: number;
  monthly_profit_usd: number;
  total_sales_count: number;
  avg_ticket_usd: number;
  total_stock_items: number;
  low_stock_count: number;
}
