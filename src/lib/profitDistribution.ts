import type { Sale } from "@/types/database";

export type ProfitRuleKind = "owner" | "split" | "mixed";

export interface PersonProfitSummary {
  id: string;
  name: string;
  ownerProfitUsd: number; // 100% de joias em que é dono
  splitProfitUsd: number; // parte dividida de joias sem dono
  totalProfitUsd: number;
  salesCount: number;
}

export interface SaleProfitBreakdown {
  totalProfitUsd: number;
  partnerProfitUsd: number;
  ownerProfitUsd: number;
  sellerSplitProfitUsd: number;
  rule: ProfitRuleKind;
  ownerNames: string[];
}

export function calculateSaleProfitBreakdown(sale: Sale): SaleProfitBreakdown {
  const items = sale.items ?? [];
  const splitA = Number(sale.profit_split_a ?? 0.7);

  if (items.length === 0) {
    const partner = Number(sale.partner_profit_usd) || 0;
    const seller = Number(sale.seller_profit_usd) || 0;
    return {
      totalProfitUsd: partner + seller,
      partnerProfitUsd: partner,
      ownerProfitUsd: 0,
      sellerSplitProfitUsd: seller,
      rule: "split",
      ownerNames: [],
    };
  }

  let totalProfitUsd = 0;
  let partnerProfitUsd = 0;
  let ownerProfitUsd = 0;
  let sellerSplitProfitUsd = 0;
  let hasOwnedItem = false;
  let hasSplitItem = false;
  const ownerNamesSet = new Set<string>();

  for (const item of items) {
    const profit = Number(item.profit_usd) || 0;
    totalProfitUsd += profit;

    const ownerId = item.product?.owner_id ?? item.product?.created_by ?? null;
    if (ownerId) {
      hasOwnedItem = true;
      ownerProfitUsd += profit;
      const name = item.product?.owner?.name ?? item.product?.creator?.full_name;
      if (name) ownerNamesSet.add(name);
    } else {
      hasSplitItem = true;
      partnerProfitUsd += profit * splitA;
      sellerSplitProfitUsd += profit * (1 - splitA);
    }
  }

  const rule: ProfitRuleKind =
    hasOwnedItem && hasSplitItem ? "mixed" : hasOwnedItem ? "owner" : "split";

  return {
    totalProfitUsd,
    partnerProfitUsd,
    ownerProfitUsd,
    sellerSplitProfitUsd,
    rule,
    ownerNames: Array.from(ownerNamesSet),
  };
}

export function aggregateFinancialDistribution(sales: Sale[]) {
  let totalRevenue = 0;
  let totalProfit = 0;
  let totalPartnerProfit = 0;
  let totalOwnerProfit = 0;
  let totalSellerSplitProfit = 0;

  const peopleMap = new Map<string, PersonProfitSummary>();
  const monthlyMap = new Map<
    string,
    { revenue: number; partnerProfit: number; ownerProfit: number; sellerProfit: number }
  >();
  const breakdownBySaleId = new Map<string, SaleProfitBreakdown>();

  function addPersonProfit(
    id: string,
    name: string,
    deltaOwner: number,
    deltaSplit: number,
    countedSales: Set<string>,
    saleId: string
  ) {
    const cur = peopleMap.get(id) ?? {
      id,
      name,
      ownerProfitUsd: 0,
      splitProfitUsd: 0,
      totalProfitUsd: 0,
      salesCount: 0,
    };
    const isNewSaleForPerson = !countedSales.has(`${id}:${saleId}`);
    if (isNewSaleForPerson) countedSales.add(`${id}:${saleId}`);

    peopleMap.set(id, {
      id,
      name: cur.name || name,
      ownerProfitUsd: cur.ownerProfitUsd + deltaOwner,
      splitProfitUsd: cur.splitProfitUsd + deltaSplit,
      totalProfitUsd: cur.totalProfitUsd + deltaOwner + deltaSplit,
      salesCount: cur.salesCount + (isNewSaleForPerson ? 1 : 0),
    });
  }

  const countedSales = new Set<string>();

  for (const sale of sales) {
    const breakdown = calculateSaleProfitBreakdown(sale);
    breakdownBySaleId.set(sale.id, breakdown);

    totalRevenue += Number(sale.total_usd) || 0;
    totalProfit += breakdown.totalProfitUsd;
    totalPartnerProfit += breakdown.partnerProfitUsd;
    totalOwnerProfit += breakdown.ownerProfitUsd;
    totalSellerSplitProfit += breakdown.sellerSplitProfitUsd;

    const monthKey = sale.sale_date.slice(0, 7);
    const curMonth = monthlyMap.get(monthKey) ?? {
      revenue: 0,
      partnerProfit: 0,
      ownerProfit: 0,
      sellerProfit: 0,
    };
    monthlyMap.set(monthKey, {
      revenue: curMonth.revenue + (Number(sale.total_usd) || 0),
      partnerProfit: curMonth.partnerProfit + breakdown.partnerProfitUsd,
      ownerProfit: curMonth.ownerProfit + breakdown.ownerProfitUsd,
      sellerProfit: curMonth.sellerProfit + breakdown.sellerSplitProfitUsd,
    });

    const items = sale.items ?? [];
    const splitA = Number(sale.profit_split_a ?? 0.7);

    if (items.length === 0) {
      const sellerId = sale.seller_id;
      const sellerName = (sale.seller as { full_name: string } | null)?.full_name ?? "Vendedor";
      if (breakdown.sellerSplitProfitUsd !== 0) {
        addPersonProfit(sellerId, sellerName, 0, breakdown.sellerSplitProfitUsd, countedSales, sale.id);
      }
      continue;
    }

    for (const item of items) {
      const profit = Number(item.profit_usd) || 0;
      const ownerId = item.product?.owner_id ?? item.product?.created_by ?? null;
      if (ownerId) {
        const ownerName =
          item.product?.owner?.name ?? item.product?.creator?.full_name ?? "Dono da joia";
        addPersonProfit(ownerId, ownerName, profit, 0, countedSales, sale.id);
      } else {
        const sellerShare = profit * (1 - splitA);
        const sellerId = sale.seller_id;
        const sellerName = (sale.seller as { full_name: string } | null)?.full_name ?? "Vendedor";
        addPersonProfit(sellerId, sellerName, 0, sellerShare, countedSales, sale.id);
      }
    }
  }

  const people = Array.from(peopleMap.values()).sort((a, b) => b.totalProfitUsd - a.totalProfitUsd);

  return {
    totalRevenue,
    totalProfit,
    totalPartnerProfit,
    totalOwnerProfit,
    totalSellerSplitProfit,
    avgMargin: totalRevenue ? (totalProfit / totalRevenue) * 100 : 0,
    people,
    monthlyMap,
    breakdownBySaleId,
  };
}
