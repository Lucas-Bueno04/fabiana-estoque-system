import { describe, it, expect } from "vitest";
import {
  calculateSaleProfitBreakdown,
  aggregateFinancialDistribution,
} from "@/lib/profitDistribution";
import type { Sale } from "@/types/database";

function makeSale(overrides: Partial<Sale> = {}): Sale {
  return {
    id: "sale-1",
    sale_number: "VND-0001",
    sale_date: "2026-12-14",
    seller_id: "ana-id",
    partner_id: "partner-id",
    client_name: "Cliente Teste",
    exchange_rate: 5.5,
    total_usd: 1000,
    total_brl: 5500,
    tax_rate: 15,
    profit_split_a: 0.7,
    partner_profit_usd: 350,
    seller_profit_usd: 150,
    notes: null,
    created_at: "2026-12-14T10:00:00Z",
    seller: { id: "ana-id", full_name: "Ana" } as never,
    partner: { id: "partner-id", full_name: "Parceiro" } as never,
    items: [],
    ...overrides,
  };
}

describe("profitDistribution", () => {
  it("gives 100% of profit to the jewelry owner (Fabiana), even if another seller registers the sale", () => {
    const sale = makeSale({
      items: [
        {
          id: "item-1",
          sale_id: "sale-1",
          product_id: "p1",
          quantity: 1,
          unit_price_usd: 1000,
          cost_usd: 350,
          total_usd: 1000,
          total_brl: 5500,
          profit_usd: 500,
          created_at: "2026-12-14T10:00:00Z",
          product: {
            id: "p1",
            code: "J001",
            name: "Anel Fabiana",
            created_by: "fabiana-id",
            creator: { id: "fabiana-id", full_name: "Fabiana" },
          } as never,
        },
      ],
    });

    const bd = calculateSaleProfitBreakdown(sale);
    expect(bd.rule).toBe("owner");
    expect(bd.ownerProfitUsd).toBe(500);
    expect(bd.partnerProfitUsd).toBe(0);
    expect(bd.sellerSplitProfitUsd).toBe(0);
    expect(bd.ownerNames).toEqual(["Fabiana"]);

    const agg = aggregateFinancialDistribution([sale]);
    expect(agg.totalPartnerProfit).toBe(0);
    expect(agg.totalOwnerProfit).toBe(500);
    expect(agg.people).toHaveLength(1);
    expect(agg.people[0]).toMatchObject({
      id: "fabiana-id",
      name: "Fabiana",
      ownerProfitUsd: 500,
      splitProfitUsd: 0,
      totalProfitUsd: 500,
    });
  });

  it("splits profit using configured profit_split_a when jewelry has no owner", () => {
    const sale = makeSale({
      profit_split_a: 0.7,
      items: [
        {
          id: "item-1",
          sale_id: "sale-1",
          product_id: "p2",
          quantity: 1,
          unit_price_usd: 1000,
          cost_usd: 350,
          total_usd: 1000,
          total_brl: 5500,
          profit_usd: 500,
          created_at: "2026-12-14T10:00:00Z",
          product: {
            id: "p2",
            code: "J002",
            name: "Colar Sem Dono",
            created_by: null,
            creator: null,
          } as never,
        },
      ],
    });

    const bd = calculateSaleProfitBreakdown(sale);
    expect(bd.rule).toBe("split");
    expect(bd.ownerProfitUsd).toBe(0);
    expect(bd.partnerProfitUsd).toBeCloseTo(350);
    expect(bd.sellerSplitProfitUsd).toBeCloseTo(150);

    const agg = aggregateFinancialDistribution([sale]);
    expect(agg.totalPartnerProfit).toBeCloseTo(350);
    expect(agg.people).toHaveLength(1);
    expect(agg.people[0]).toMatchObject({
      id: "ana-id",
      name: "Ana",
      ownerProfitUsd: 0,
    });
    expect(agg.people[0].splitProfitUsd).toBeCloseTo(150);
  });

  it("handles mixed sale (one owned by Ana + one without owner)", () => {
    const sale = makeSale({
      profit_split_a: 0.7,
      items: [
        {
          id: "item-1",
          sale_id: "sale-1",
          product_id: "p1",
          quantity: 1,
          unit_price_usd: 1000,
          cost_usd: 400,
          total_usd: 1000,
          total_brl: 5500,
          profit_usd: 400,
          created_at: "2026-12-14T10:00:00Z",
          product: {
            id: "p1",
            code: "J001",
            name: "Brinco Ana",
            created_by: "ana-id",
            creator: { id: "ana-id", full_name: "Ana" },
          } as never,
        },
        {
          id: "item-2",
          sale_id: "sale-1",
          product_id: "p2",
          quantity: 1,
          unit_price_usd: 500,
          cost_usd: 200,
          total_usd: 500,
          total_brl: 2750,
          profit_usd: 200,
          created_at: "2026-12-14T10:00:00Z",
          product: {
            id: "p2",
            code: "J002",
            name: "Pulseira Sem Dono",
            created_by: null,
            creator: null,
          } as never,
        },
      ],
    });

    const bd = calculateSaleProfitBreakdown(sale);
    expect(bd.rule).toBe("mixed");
    expect(bd.ownerProfitUsd).toBe(400);
    expect(bd.partnerProfitUsd).toBeCloseTo(140);
    expect(bd.sellerSplitProfitUsd).toBeCloseTo(60);

    const agg = aggregateFinancialDistribution([sale]);
    expect(agg.people).toHaveLength(1);
    expect(agg.people[0].name).toBe("Ana");
    expect(agg.people[0].ownerProfitUsd).toBe(400);
    expect(agg.people[0].splitProfitUsd).toBeCloseTo(60);
    expect(agg.people[0].totalProfitUsd).toBeCloseTo(460);
  });
});
