import { supabase } from "@/lib/supabase";
import type { Supplier } from "@/types/database";
import { auditService } from "./auditService";

export const suppliersService = {
  async list(search?: string): Promise<Supplier[]> {
    let q = supabase.from("suppliers").select("*").order("name");
    if (search) q = q.ilike("name", `%${search}%`);
    const { data, error } = await q;
    if (error) throw error;
    return data ?? [];
  },

  async getById(id: string): Promise<Supplier | null> {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return null;
    return data;
  },

  async create(payload: Omit<Supplier, "id" | "created_at">): Promise<Supplier> {
    const { data, error } = await supabase
      .from("suppliers")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    await auditService.log("CREATE", "suppliers", data.id, null, data);
    return data;
  },

  async update(id: string, payload: Partial<Supplier>): Promise<Supplier> {
    const old = await this.getById(id);
    const { data, error } = await supabase
      .from("suppliers")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    await auditService.log("UPDATE", "suppliers", id, old, data);
    return data;
  },

  async delete(id: string): Promise<void> {
    const old = await this.getById(id);
    const { error } = await supabase.from("suppliers").delete().eq("id", id);
    if (error) throw error;
    await auditService.log("DELETE", "suppliers", id, old, null);
  },
};
