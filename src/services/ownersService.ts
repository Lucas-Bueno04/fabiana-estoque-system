import { supabase } from "@/lib/supabase";
import type { Owner } from "@/types/database";
import { auditService } from "./auditService";

export interface CreateOwnerPayload {
  name: string;
  notes?: string | null;
  active?: boolean;
}

export const ownersService = {
  async list(activeOnly = false): Promise<Owner[]> {
    let q = supabase.from("owners").select("*").order("name");
    if (activeOnly) q = q.eq("active", true);
    const { data, error } = await q;
    if (error) {
      // Fallback silencioso se a migration 006_owners.sql ainda não foi executada
      if (error.code === "42P01" || error.code === "PGRST205" || /owners/i.test(error.message ?? "")) {
        return [];
      }
      throw error;
    }
    return (data ?? []) as Owner[];
  },

  async getById(id: string): Promise<Owner | null> {
    const { data, error } = await supabase
      .from("owners")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return null;
    return data as Owner;
  },

  async create(payload: CreateOwnerPayload, userId: string): Promise<Owner> {
    const { data, error } = await supabase
      .from("owners")
      .insert({
        name: payload.name.trim(),
        notes: payload.notes?.trim() || null,
        active: payload.active ?? true,
      })
      .select()
      .single();
    if (error) throw error;
    await auditService.log("CREATE", "owners", data.id, null, data, userId);
    return data as Owner;
  },

  async update(id: string, payload: Partial<CreateOwnerPayload>, userId: string): Promise<Owner> {
    const old = await this.getById(id);
    const updateData: Record<string, unknown> = {};
    if (payload.name !== undefined) updateData.name = payload.name.trim();
    if ("notes" in payload) updateData.notes = payload.notes?.trim() || null;
    if (payload.active !== undefined) updateData.active = payload.active;

    const { data, error } = await supabase
      .from("owners")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    await auditService.log("UPDATE", "owners", id, old, data, userId);
    return data as Owner;
  },

  async delete(id: string, userId: string): Promise<void> {
    const old = await this.getById(id);
    const { error } = await supabase.from("owners").delete().eq("id", id);
    if (error) throw error;
    await auditService.log("DELETE", "owners", id, old, null, userId);
  },
};
