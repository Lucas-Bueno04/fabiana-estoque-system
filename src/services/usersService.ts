import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/database";
import { auditService } from "./auditService";

export const usersService = {
  async list(): Promise<Profile[]> {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("full_name");
    if (error) throw error;
    return data ?? [];
  },

  async getById(id: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return null;
    return data;
  },

  async update(id: string, payload: Partial<Pick<Profile, "full_name" | "role" | "active">>): Promise<Profile> {
    const old = await this.getById(id);
    const { data, error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    await auditService.log("UPDATE", "profiles", id, old, data);
    return data;
  },

  async createUser(email: string, password: string, fullName: string, role: "admin" | "user"): Promise<void> {
    // Uses a secondary client so the current session is not replaced by signUp
    const tempClient = createClient(
      import.meta.env.VITE_SUPABASE_URL as string,
      import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data, error } = await tempClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } },
    });

    if (error) throw error;

    // signUp returns a fake user object when email already exists (Supabase anti-enumeration)
    if (!data.user || data.user.identities?.length === 0) {
      throw new Error("Este e-mail já está cadastrado.");
    }

    // Trigger was removed; create profile directly from frontend.
    if (data.user) {
      const { error: profileError } = await supabase.from("profiles").upsert({
        id: data.user.id,
        email,
        full_name: fullName,
        role,
        active: true,
      });
      if (profileError) throw profileError;
    }
  },

  async listSellers(): Promise<Pick<Profile, "id" | "full_name">[]> {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("active", true)
      .order("full_name");
    return data ?? [];
  },
};
