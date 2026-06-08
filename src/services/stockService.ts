import { supabase } from "@/lib/supabase";
import type { StockMovement, StockMovementType } from "@/types/database";

export const stockService = {
  async listMovements(filters?: {
    productId?: string;
    type?: StockMovementType;
    from?: string;
    to?: string;
    limit?: number;
  }): Promise<StockMovement[]> {
    let q = supabase
      .from("stock_movements")
      .select("*, product:products(id,code,name), profile:profiles(id,full_name)")
      .order("created_at", { ascending: false });

    if (filters?.productId) q = q.eq("product_id", filters.productId);
    if (filters?.type) q = q.eq("type", filters.type);
    if (filters?.from) q = q.gte("created_at", filters.from);
    if (filters?.to) q = q.lte("created_at", filters.to);
    if (filters?.limit) q = q.limit(filters.limit);

    const { data, error } = await q;
    if (error) throw error;
    return data ?? [];
  },

  async addMovement(payload: {
    product_id: string;
    quantity: number;
    type: StockMovementType;
    user_id: string;
    notes?: string;
    sale_id?: string;
  }): Promise<StockMovement> {
    const { data, error } = await supabase
      .from("stock_movements")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
