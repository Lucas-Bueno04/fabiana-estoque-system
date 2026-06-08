import { supabase } from "@/lib/supabase";
import type { SystemSetting } from "@/types/database";

const ALLOWED_SETTING_KEYS = new Set([
  "tax_rate",
  "profit_split_a",
  "default_min_stock",
  "fallback_usd_brl",
  "company_name",
  "default_markup",
]);

export const settingsService = {
  async getAll(): Promise<SystemSetting[]> {
    const { data, error } = await supabase.from("system_settings").select("*").order("key");
    if (error) throw error;
    return data ?? [];
  },

  async get(key: string): Promise<string | null> {
    const { data } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", key)
      .single();
    return data?.value ?? null;
  },

  async set(key: string, value: string): Promise<void> {
    if (!ALLOWED_SETTING_KEYS.has(key)) {
      throw new Error(`Configuração inválida: ${key}`);
    }
    const { error } = await supabase
      .from("system_settings")
      .update({ value })
      .eq("key", key);
    if (error) throw error;
  },

  async getAsNumber(key: string, fallback: number): Promise<number> {
    const val = await this.get(key);
    const n = parseFloat(val ?? "");
    return isNaN(n) ? fallback : n;
  },
};
