import { supabase } from "@/lib/supabase";
import type { Sale } from "@/types/database";
import { fetchUsdBrlRate } from "./exchangeRate";
import { settingsService } from "./settingsService";
import { stockService } from "./stockService";
import { auditService } from "./auditService";

export interface CreateSalePayload {
  sale_date: string;
  seller_id: string;
  partner_id: string;
  client_name?: string;
  notes?: string;
  items: Array<{
    product_id: string;
    quantity: number;
    unit_price_usd: number;
    cost_usd: number;
  }>;
}

const SALE_WITH_OWNERS_SELECT = `
  *,
  seller:profiles!sales_seller_id_fkey(id,full_name),
  partner:profiles!sales_partner_id_fkey(id,full_name),
  items:sale_items(*, product:products(id,code,name,owner_id,owner:owners(id,name),created_by,creator:profiles(id,full_name)))
`;

const SALE_WITH_CREATORS_SELECT = `
  *,
  seller:profiles!sales_seller_id_fkey(id,full_name),
  partner:profiles!sales_partner_id_fkey(id,full_name),
  items:sale_items(*, product:products(id,code,name,created_by,creator:profiles(id,full_name)))
`;

const SALE_BASE_SELECT = `
  *,
  seller:profiles!sales_seller_id_fkey(id,full_name),
  partner:profiles!sales_partner_id_fkey(id,full_name),
  items:sale_items(*, product:products(id,code,name))
`;

export const salesService = {
  async list(filters?: {
    from?: string;
    to?: string;
    sellerId?: string;
    partnerId?: string;
  }): Promise<Sale[]> {
    const buildQuery = (selectClause: string) => {
      let q = supabase
        .from("sales")
        .select(selectClause)
        .order("sale_date", { ascending: false });

      if (filters?.from) q = q.gte("sale_date", filters.from);
      if (filters?.to) q = q.lte("sale_date", filters.to);
      if (filters?.sellerId) q = q.eq("seller_id", filters.sellerId);
      if (filters?.partnerId) q = q.eq("partner_id", filters.partnerId);
      return q;
    };

    let { data, error } = await buildQuery(SALE_WITH_OWNERS_SELECT);
    if (error && (error.code === "PGRST200" || error.code === "42703" || error.code === "42P01" || /owner/i.test(error.message ?? ""))) {
      const fb1 = await buildQuery(SALE_WITH_CREATORS_SELECT);
      data = fb1.data;
      error = fb1.error;
    }
    if (error && (error.code === "PGRST200" || error.code === "42703" || /created_by/i.test(error.message ?? ""))) {
      const fallback = await buildQuery(SALE_BASE_SELECT);
      data = fallback.data;
      error = fallback.error;
    }
    if (error) throw error;
    return (data ?? []) as unknown as Sale[];
  },

  async getById(id: string): Promise<Sale | null> {
    let { data, error } = await supabase
      .from("sales")
      .select(SALE_WITH_OWNERS_SELECT)
      .eq("id", id)
      .single();
    if (error && (error.code === "PGRST200" || error.code === "42703" || error.code === "42P01" || /owner/i.test(error.message ?? ""))) {
      const fb1 = await supabase
        .from("sales")
        .select(SALE_WITH_CREATORS_SELECT)
        .eq("id", id)
        .single();
      data = fb1.data;
      error = fb1.error;
    }
    if (error && (error.code === "PGRST200" || error.code === "42703" || /created_by/i.test(error.message ?? ""))) {
      const fallback = await supabase
        .from("sales")
        .select(SALE_BASE_SELECT)
        .eq("id", id)
        .single();
      data = fallback.data;
      error = fallback.error;
    }
    if (error) return null;
    return data as unknown as Sale;
  },

  async create(payload: CreateSalePayload, userId: string): Promise<Sale> {
    // 1. Busca cotação
    let rate = await fetchUsdBrlRate();
    if (!rate) {
      rate = await settingsService.getAsNumber("fallback_usd_brl", 5.5);
    }

    // 2. Configurações do sistema
    const taxRate = await settingsService.getAsNumber("tax_rate", 15);
    const splitA = await settingsService.getAsNumber("profit_split_a", 0.7);

    // 2.5 Busca o dono (owner_id, com fallback para created_by) de cada joia vendida:
    // se a joia tem dono cadastrado, 100% do lucro vai para o dono;
    // caso contrário, divide normalmente pelo split configurado.
    const productIds = Array.from(new Set(payload.items.map((i) => i.product_id)));
    const ownerByProductId = new Map<string, string | null>();
    if (productIds.length > 0) {
      const ownerQuery = await supabase
        .from("products")
        .select("id, owner_id, created_by")
        .in("id", productIds);
      let prodOwners = ownerQuery.data;
      if (ownerQuery.error) {
        const fb = await supabase
          .from("products")
          .select("id, created_by")
          .in("id", productIds);
        prodOwners = fb.data as typeof prodOwners;
      }
      for (const p of prodOwners ?? []) {
        const row = p as { id: string; owner_id?: string | null; created_by?: string | null };
        ownerByProductId.set(row.id, row.owner_id ?? row.created_by ?? null);
      }
    }

    // 3. Calcula totais item por item
    let totalUsd = 0;
    let partnerProfit = 0;
    let sellerProfit = 0;

    const itemsData = payload.items.map((item) => {
      const totalItem = item.quantity * item.unit_price_usd;
      const costTotal = item.quantity * item.cost_usd;
      const profitItem = totalItem - costTotal - totalItem * (taxRate / 100);
      totalUsd += totalItem;

      const hasOwner = !!ownerByProductId.get(item.product_id);
      if (hasOwner) {
        sellerProfit += profitItem;
      } else {
        partnerProfit += profitItem * splitA;
        sellerProfit += profitItem * (1 - splitA);
      }

      return {
        ...item,
        total_brl: totalItem * rate,
        profit_usd: profitItem,
      };
    });

    const totalBrl = totalUsd * rate;

    // 4. Insere venda
    const { data: sale, error: saleErr } = await supabase
      .from("sales")
      .insert({
        sale_date: payload.sale_date,
        seller_id: payload.seller_id,
        partner_id: payload.partner_id,
        client_name: payload.client_name ?? null,
        notes: payload.notes ?? null,
        exchange_rate: rate,
        total_usd: totalUsd,
        total_brl: totalBrl,
        tax_rate: taxRate,
        profit_split_a: splitA,
        partner_profit_usd: partnerProfit,
        seller_profit_usd: sellerProfit,
      })
      .select()
      .single();

    if (saleErr) throw saleErr;

    // 5. Insere itens
    const itemInserts = itemsData.map((it) => ({ ...it, sale_id: sale.id }));
    const { error: itemErr } = await supabase.from("sale_items").insert(itemInserts);
    if (itemErr) throw itemErr;

    // 6. Registra movimentações de estoque (saída)
    for (const item of payload.items) {
      await stockService.addMovement({
        product_id: item.product_id,
        quantity: -item.quantity,
        type: "sale",
        user_id: userId,
        sale_id: sale.id,
        notes: `Venda ${sale.sale_number}`,
      });
    }

    await auditService.log("CREATE", "sales", sale.id, null, sale, userId);
    return sale;
  },

  async delete(id: string, userId: string): Promise<void> {
    const old = await this.getById(id);
    const { error } = await supabase.from("sales").delete().eq("id", id);
    if (error) throw error;
    await auditService.log("DELETE", "sales", id, old, null, userId);
  },

  async getDashboardStats() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
    const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().split("T")[0];

    const { data: allSales } = await supabase
      .from("sales")
      .select("total_usd, partner_profit_usd, seller_profit_usd, sale_date, created_at");

    const { data: monthlySales } = await supabase
      .from("sales")
      .select("total_usd, partner_profit_usd, seller_profit_usd")
      .gte("sale_date", startOfMonth);

    const { data: annualSales } = await supabase
      .from("sales")
      .select("total_usd")
      .gte("sale_date", startOfYear);

    const total = allSales?.reduce((s, r) => s + r.total_usd, 0) ?? 0;
    const monthly = monthlySales?.reduce((s, r) => s + r.total_usd, 0) ?? 0;
    const annual = annualSales?.reduce((s, r) => s + r.total_usd, 0) ?? 0;
    const totalProfit = allSales?.reduce(
      (s, r) => s + r.partner_profit_usd + r.seller_profit_usd, 0
    ) ?? 0;
    const monthlyProfit = monthlySales?.reduce(
      (s, r) => s + r.partner_profit_usd + r.seller_profit_usd, 0
    ) ?? 0;
    const count = allSales?.length ?? 0;

    return {
      total_revenue_usd: total,
      monthly_revenue_usd: monthly,
      annual_revenue_usd: annual,
      total_profit_usd: totalProfit,
      monthly_profit_usd: monthlyProfit,
      total_sales_count: count,
      avg_ticket_usd: count ? total / count : 0,
    };
  },

  async getMonthlyRevenue(months = 12): Promise<{ month: string; revenue: number; profit: number }[]> {
    const start = new Date();
    start.setMonth(start.getMonth() - months + 1);
    start.setDate(1);

    const { data } = await supabase
      .from("sales")
      .select("sale_date, total_usd, partner_profit_usd, seller_profit_usd")
      .gte("sale_date", start.toISOString().split("T")[0])
      .order("sale_date");

    const map = new Map<string, { revenue: number; profit: number }>();

    (data ?? []).forEach((s) => {
      const key = s.sale_date.slice(0, 7); // YYYY-MM
      const cur = map.get(key) ?? { revenue: 0, profit: 0 };
      map.set(key, {
        revenue: cur.revenue + s.total_usd,
        profit: cur.profit + s.partner_profit_usd + s.seller_profit_usd,
      });
    });

    return Array.from(map.entries()).map(([month, v]) => ({ month, ...v }));
  },
};
