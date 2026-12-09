import { supabase } from "@/lib/supabase";
import type { Product } from "@/types/database";
import { auditService } from "./auditService";

export interface ProductFilters {
  status?: string;
  supplierId?: string;
  search?: string;
  category?: string;
  costMin?: number;
  costMax?: number;
  stockMin?: number;
  stockMax?: number;
}

export const productsService = {
  async list(filters?: ProductFilters): Promise<Product[]> {
    let q = supabase
      .from("products")
      .select("*, supplier:suppliers(id, name)")
      .order("name");

    if (filters?.status) q = q.eq("status", filters.status);
    if (filters?.supplierId) q = q.eq("supplier_id", filters.supplierId);
    if (filters?.search) q = q.ilike("name", `%${filters.search}%`);
    if (filters?.category) q = q.eq("category", filters.category);
    if (filters?.costMin != null) q = q.gte("cost_usd", filters.costMin);
    if (filters?.costMax != null) q = q.lte("cost_usd", filters.costMax);
    if (filters?.stockMin != null) q = q.gte("stock_quantity", filters.stockMin);
    if (filters?.stockMax != null) q = q.lte("stock_quantity", filters.stockMax);

    const { data, error } = await q;
    if (error) throw error;
    return data ?? [];
  },

  async listCategories(): Promise<string[]> {
    const { data, error } = await supabase.from("products").select("category").not("category", "is", null);
    if (error) throw error;
    const unique = Array.from(new Set((data ?? []).map((p) => p.category as string).filter(Boolean)));
    return unique.sort((a, b) => a.localeCompare(b, "pt-BR"));
  },

  async getById(id: string): Promise<Product | null> {
    const { data, error } = await supabase
      .from("products")
      .select("*, supplier:suppliers(id, name)")
      .eq("id", id)
      .single();
    if (error) return null;
    return data;
  },

  async create(payload: {
    code: string;
    name: string;
    description?: string;
    category?: string;
    supplier_id?: string;
    image_url?: string;
    cost_usd: number;
    markup: number;
    min_stock: number;
    status: "active" | "inactive";
  }): Promise<Product> {
    const { data, error } = await supabase
      .from("products")
      .insert({
        ...payload,
        supplier_id: payload.supplier_id || null,
        category: payload.category || null,
        description: payload.description || null,
        stock_quantity: 0,
      })
      .select()
      .single();
    if (error) throw error;
    await auditService.log("CREATE", "products", data.id, null, data);
    return data;
  },

  async update(id: string, payload: Partial<Product>, userId: string): Promise<Product> {
    const old = await this.getById(id);
    const { data, error } = await supabase
      .from("products")
      .update({
        ...payload,
        ...("supplier_id" in payload ? { supplier_id: payload.supplier_id || null } : {}),
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    await auditService.log("UPDATE", "products", id, old, data, userId);
    return data;
  },

  async delete(id: string, userId: string): Promise<void> {
    const old = await this.getById(id);
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    await auditService.log("DELETE", "products", id, old, null, userId);
  },

  async uploadImage(file: File, productId: string): Promise<string> {
    const ALLOWED_TYPES: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
    };

    if (!ALLOWED_TYPES[file.type]) {
      throw new Error("Formato inválido. Use JPEG, PNG, WEBP ou GIF.");
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Arquivo muito grande. Máximo 5 MB.");
    }

    const ext = ALLOWED_TYPES[file.type];
    const path = `${productId}.${ext}`;
    const { error } = await supabase.storage
      .from("product-images")
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) throw error;
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  },

  async getLowStock(): Promise<Product[]> {
    const { data, error } = await supabase
      .from("products")
      .select("*, supplier:suppliers(id,name)")
      .filter("stock_quantity", "lte", supabase.rpc)
      .order("stock_quantity");
    if (error) throw error;
    // Filter client-side: products where stock_quantity <= min_stock
    return (data ?? []).filter((p) => p.stock_quantity <= p.min_stock);
  },

  async getLowStockProducts(): Promise<Product[]> {
    const { data, error } = await supabase
      .from("products")
      .select("*, supplier:suppliers(id,name)")
      .eq("status", "active")
      .order("stock_quantity");
    if (error) throw error;
    return (data ?? []).filter((p) => p.stock_quantity <= p.min_stock);
  },
};
