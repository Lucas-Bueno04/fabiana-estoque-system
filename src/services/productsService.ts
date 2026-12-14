import { supabase } from "@/lib/supabase";
import type { Product } from "@/types/database";
import { auditService } from "./auditService";

export interface ProductFilters {
  status?: string;
  supplierId?: string;
  search?: string;
  category?: string;
  createdBy?: string; // UUID ou "__none__" para produtos sem responsável
  costMin?: number;
  costMax?: number;
  stockMin?: number;
  stockMax?: number;
}

const PRODUCT_BASE_SELECT = "*, supplier:suppliers(id, name)";
const PRODUCT_WITH_CREATOR_SELECT = "*, supplier:suppliers(id, name), creator:profiles(id, full_name)";

export const productsService = {
  async list(filters?: ProductFilters): Promise<Product[]> {
    const buildQuery = (selectClause: string, includeCreatedByFilter: boolean) => {
      let q = supabase
        .from("products")
        .select(selectClause)
        .order("name");

      if (filters?.status) q = q.eq("status", filters.status);
      if (filters?.supplierId) q = q.eq("supplier_id", filters.supplierId);
      if (filters?.search) q = q.ilike("name", `%${filters.search}%`);
      if (filters?.category) q = q.eq("category", filters.category);
      if (includeCreatedByFilter && filters?.createdBy) {
        if (filters.createdBy === "__none__") {
          q = q.is("created_by", null);
        } else {
          q = q.eq("created_by", filters.createdBy);
        }
      }
      if (filters?.costMin != null) q = q.gte("cost_usd", filters.costMin);
      if (filters?.costMax != null) q = q.lte("cost_usd", filters.costMax);
      if (filters?.stockMin != null) q = q.gte("stock_quantity", filters.stockMin);
      if (filters?.stockMax != null) q = q.lte("stock_quantity", filters.stockMax);
      return q;
    };

    let { data, error } = await buildQuery(PRODUCT_WITH_CREATOR_SELECT, true);
    // Fallback se a migration 005_products_created_by.sql ainda não foi executada
    if (error && (error.code === "PGRST200" || error.code === "42703" || /created_by/i.test(error.message ?? ""))) {
      const fallback = await buildQuery(PRODUCT_BASE_SELECT, false);
      data = fallback.data;
      error = fallback.error;
    }
    if (error) throw error;
    return (data ?? []) as unknown as Product[];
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
    created_by?: string | null;
  }): Promise<Product> {
    const { data, error } = await supabase
      .from("products")
      .insert({
        ...payload,
        supplier_id: payload.supplier_id || null,
        category: payload.category || null,
        description: payload.description || null,
        ...("created_by" in payload ? { created_by: payload.created_by || null } : {}),
        stock_quantity: 0,
      })
      .select()
      .single();
    if (error) throw error;
    await auditService.log("CREATE", "products", data.id, null, data, payload.created_by ?? undefined);
    return data;
  },

  async update(id: string, payload: Partial<Product>, userId: string): Promise<Product> {
    const old = await this.getById(id);
    const { data, error } = await supabase
      .from("products")
      .update({
        ...payload,
        ...("supplier_id" in payload ? { supplier_id: payload.supplier_id || null } : {}),
        ...("created_by" in payload ? { created_by: payload.created_by || null } : {}),
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    await auditService.log("UPDATE", "products", id, old, data, userId);
    return data;
  },

  async assignCreatedBy(productIds: string[], creatorUserId: string, actorUserId: string): Promise<number> {
    if (productIds.length === 0) return 0;
    const { data, error } = await supabase
      .from("products")
      .update({ created_by: creatorUserId })
      .in("id", productIds)
      .select("id");
    if (error) throw error;
    const updatedCount = data?.length ?? productIds.length;
    await auditService.log(
      "UPDATE",
      "products",
      productIds[0],
      null,
      { bulk_assign_created_by: creatorUserId, count: updatedCount },
      actorUserId
    );
    return updatedCount;
  },

  async assignCreatedByToUnassigned(creatorUserId: string, actorUserId: string): Promise<number> {
    const { data, error } = await supabase
      .from("products")
      .update({ created_by: creatorUserId })
      .is("created_by", null)
      .select("id");
    if (error) throw error;
    const updatedCount = data?.length ?? 0;
    if (updatedCount > 0) {
      await auditService.log(
        "UPDATE",
        "products",
        data![0].id,
        null,
        { bulk_assign_unassigned_created_by: creatorUserId, count: updatedCount },
        actorUserId
      );
    }
    return updatedCount;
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
