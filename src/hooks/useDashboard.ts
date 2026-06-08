import { useQuery } from "@tanstack/react-query";
import { salesService } from "@/services/salesService";
import { productsService } from "@/services/productsService";
import { supabase } from "@/lib/supabase";

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: () => salesService.getDashboardStats(),
    staleTime: 60_000,
  });
}

export function useMonthlyRevenue() {
  return useQuery({
    queryKey: ["dashboard", "monthly-revenue"],
    queryFn: () => salesService.getMonthlyRevenue(12),
    staleTime: 60_000,
  });
}

export function useLowStockProducts() {
  return useQuery({
    queryKey: ["dashboard", "low-stock"],
    queryFn: () => productsService.getLowStockProducts(),
    staleTime: 30_000,
  });
}

export function useTopProducts() {
  return useQuery({
    queryKey: ["dashboard", "top-products"],
    queryFn: async () => {
      const { data } = await supabase
        .from("sale_items")
        .select("product_id, quantity, total_usd, product:products(name)")
        .order("total_usd", { ascending: false })
        .limit(50);

      const map = new Map<string, { name: string; quantity: number; revenue: number }>();
      (data ?? []).forEach((item) => {
        const prod = item.product as unknown as { name: string } | null;
        const prev = map.get(item.product_id) ?? { name: prod?.name ?? "—", quantity: 0, revenue: 0 };
        map.set(item.product_id, {
          name: prev.name,
          quantity: prev.quantity + item.quantity,
          revenue: prev.revenue + item.total_usd,
        });
      });

      return Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);
    },
    staleTime: 60_000,
  });
}

export function useTopSellers() {
  return useQuery({
    queryKey: ["dashboard", "top-sellers"],
    queryFn: async () => {
      const { data } = await supabase
        .from("sales")
        .select("seller_id, total_usd, seller_profit_usd, seller:profiles!sales_seller_id_fkey(full_name)");

      const map = new Map<string, { name: string; revenue: number; profit: number; count: number }>();
      (data ?? []).forEach((s) => {
        const seller = s.seller as unknown as { full_name: string } | null;
        const prev = map.get(s.seller_id) ?? { name: seller?.full_name ?? "—", revenue: 0, profit: 0, count: 0 };
        map.set(s.seller_id, {
          name: prev.name,
          revenue: prev.revenue + s.total_usd,
          profit: prev.profit + s.seller_profit_usd,
          count: prev.count + 1,
        });
      });

      return Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
    },
    staleTime: 60_000,
  });
}
