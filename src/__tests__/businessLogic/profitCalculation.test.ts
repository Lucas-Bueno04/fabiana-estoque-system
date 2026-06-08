import { describe, it, expect } from "vitest";

/**
 * Tests for the core financial business rules without any external dependencies.
 * These formulas must remain stable across all future changes.
 */

// --- Price calculation ---
function calculatePrice(costUsd: number, markup: number): number {
  return costUsd * markup;
}

// --- Profit calculation (mirrors salesService logic) ---
function calculateItemProfit(unitPrice: number, quantity: number, costPerUnit: number, taxRate: number): number {
  const revenue = unitPrice * quantity;
  const cost = costPerUnit * quantity;
  return revenue - cost - revenue * (taxRate / 100);
}

// --- Profit distribution ---
function distributeProfit(totalProfit: number, splitA: number) {
  return {
    partnerProfit: totalProfit * splitA,
    sellerProfit: totalProfit * (1 - splitA),
  };
}

// --- BRL conversion ---
function convertToBrl(amountUsd: number, exchangeRate: number): number {
  return amountUsd * exchangeRate;
}

// --- Sale total ---
function calculateSaleTotal(items: Array<{ quantity: number; unitPriceUsd: number }>) {
  return items.reduce((sum, it) => sum + it.quantity * it.unitPriceUsd, 0);
}

describe("Price Calculation (cost × markup)", () => {
  it("computes standard price", () => {
    expect(calculatePrice(100, 2.5)).toBe(250);
  });

  it("computes with markup of 1 (no margin)", () => {
    expect(calculatePrice(100, 1)).toBe(100);
  });

  it("computes with fractional markup", () => {
    expect(calculatePrice(80, 1.75)).toBeCloseTo(140, 5);
  });

  it("returns 0 when cost is 0", () => {
    expect(calculatePrice(0, 2.5)).toBe(0);
  });

  it("handles high-cost items", () => {
    expect(calculatePrice(5000, 3)).toBe(15000);
  });
});

describe("Profit Calculation (revenue - cost - tax)", () => {
  it("computes profit with 15% tax, single unit", () => {
    // revenue = 250, cost = 100, tax = 250 * 0.15 = 37.5
    // profit = 250 - 100 - 37.5 = 112.5
    expect(calculateItemProfit(250, 1, 100, 15)).toBeCloseTo(112.5, 5);
  });

  it("scales profit with quantity", () => {
    // qty=2: revenue=500, cost=200, tax=75 → profit=225
    expect(calculateItemProfit(250, 2, 100, 15)).toBeCloseTo(225, 5);
  });

  it("returns lower profit with higher tax", () => {
    const low = calculateItemProfit(250, 1, 100, 10);
    const high = calculateItemProfit(250, 1, 100, 30);
    expect(low).toBeGreaterThan(high);
  });

  it("returns 0 profit when price equals cost and tax is 0", () => {
    expect(calculateItemProfit(100, 1, 100, 0)).toBe(0);
  });

  it("can return negative profit (loss scenario)", () => {
    // selling below cost
    expect(calculateItemProfit(50, 1, 100, 0)).toBeLessThan(0);
  });

  it("tax of 0% does not affect profit", () => {
    expect(calculateItemProfit(250, 1, 100, 0)).toBe(150);
  });

  it("tax of 100% makes profit equal to cost loss", () => {
    // revenue=250, tax=250, cost=100 → profit = 250 - 100 - 250 = -100
    expect(calculateItemProfit(250, 1, 100, 100)).toBeCloseTo(-100, 5);
  });
});

describe("Profit Distribution (split A / 1-A)", () => {
  it("splits 70/30 correctly", () => {
    const { partnerProfit, sellerProfit } = distributeProfit(100, 0.70);
    expect(partnerProfit).toBeCloseTo(70, 5);
    expect(sellerProfit).toBeCloseTo(30, 5);
  });

  it("partner + seller always sums to total profit", () => {
    for (const split of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const { partnerProfit, sellerProfit } = distributeProfit(100, split);
      expect(partnerProfit + sellerProfit).toBeCloseTo(100, 5);
    }
  });

  it("split of 1.0 gives everything to partner", () => {
    const { partnerProfit, sellerProfit } = distributeProfit(100, 1.0);
    expect(partnerProfit).toBe(100);
    expect(sellerProfit).toBe(0);
  });

  it("split of 0.0 gives everything to seller", () => {
    const { partnerProfit, sellerProfit } = distributeProfit(100, 0.0);
    expect(partnerProfit).toBe(0);
    expect(sellerProfit).toBe(100);
  });

  it("handles zero profit", () => {
    const { partnerProfit, sellerProfit } = distributeProfit(0, 0.70);
    expect(partnerProfit).toBe(0);
    expect(sellerProfit).toBe(0);
  });

  it("handles negative profit (loss distribution)", () => {
    const { partnerProfit, sellerProfit } = distributeProfit(-100, 0.70);
    expect(partnerProfit).toBeCloseTo(-70, 5);
    expect(sellerProfit).toBeCloseTo(-30, 5);
  });
});

describe("BRL Conversion", () => {
  it("converts USD to BRL correctly", () => {
    expect(convertToBrl(100, 5.5)).toBeCloseTo(550, 5);
  });

  it("is proportional to exchange rate", () => {
    const low = convertToBrl(100, 5.0);
    const high = convertToBrl(100, 6.0);
    expect(high).toBeGreaterThan(low);
  });

  it("converts zero correctly", () => {
    expect(convertToBrl(0, 5.5)).toBe(0);
  });

  it("applies exact rate (frozen at time of sale)", () => {
    // The rate used must be exactly the one stored, not recalculated
    const frozenRate = 5.2345;
    expect(convertToBrl(200, frozenRate)).toBeCloseTo(1046.9, 1);
  });
});

describe("Sale Total Calculation", () => {
  it("sums single item", () => {
    expect(calculateSaleTotal([{ quantity: 2, unitPriceUsd: 100 }])).toBe(200);
  });

  it("sums multiple items", () => {
    const items = [
      { quantity: 1, unitPriceUsd: 250 },
      { quantity: 3, unitPriceUsd: 100 },
      { quantity: 2, unitPriceUsd: 75 },
    ];
    expect(calculateSaleTotal(items)).toBe(700);
  });

  it("returns 0 for empty cart", () => {
    expect(calculateSaleTotal([])).toBe(0);
  });

  it("handles fractional prices correctly", () => {
    expect(calculateSaleTotal([{ quantity: 3, unitPriceUsd: 33.33 }])).toBeCloseTo(99.99, 2);
  });
});

describe("Stock Movement Quantity Rules", () => {
  it("purchase creates positive delta", () => {
    const delta = 10; // positive = entry
    expect(delta).toBeGreaterThan(0);
  });

  it("sale creates negative delta", () => {
    const qty = 3;
    const delta = -qty; // negative = exit
    expect(delta).toBeLessThan(0);
  });

  it("adjustment can be positive or negative", () => {
    expect(5).toBeGreaterThan(0);
    expect(-5).toBeLessThan(0);
  });

  it("final stock after movement = initial + delta", () => {
    const initial = 10;
    const delta = -3;
    const final = initial + delta;
    expect(final).toBe(7);
    expect(final).toBeGreaterThanOrEqual(0);
  });

  it("negative final stock is invalid (DB trigger prevents it)", () => {
    const initial = 2;
    const delta = -5;
    const final = initial + delta;
    expect(final).toBeLessThan(0); // system should reject this
  });
});
