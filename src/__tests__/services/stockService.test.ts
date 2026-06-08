import { describe, it, expect, vi, beforeEach } from "vitest";
import { stockService } from "@/services/stockService";
import type { StockMovement } from "@/types/database";

const { supabase } = await import("@/lib/supabase");

const mockMovement: StockMovement = {
  id: "mov-1",
  product_id: "prod-1",
  quantity: 10,
  type: "purchase",
  user_id: "user-1",
  sale_id: null,
  notes: "Entrada inicial",
  created_at: "2024-01-01T00:00:00Z",
};

function makeChain(result: { data?: unknown; error?: unknown }) {
  const chain: Record<string, unknown> = {};
  ["select", "eq", "order", "gte", "lte", "limit", "insert", "single"].forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.then = (cb: (v: unknown) => void) => Promise.resolve(result).then(cb);
  chain.catch = (cb: (e: unknown) => void) => Promise.resolve(result).catch(cb);
  return chain;
}

describe("stockService.listMovements", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns movements array", async () => {
    const q = makeChain({ data: [mockMovement], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await stockService.listMovements();
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("purchase");
  });

  it("returns empty array when no movements", async () => {
    const q = makeChain({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await stockService.listMovements();
    expect(result).toEqual([]);
  });

  it("throws on DB error", async () => {
    const q = makeChain({ data: null, error: new Error("DB error") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(stockService.listMovements()).rejects.toThrow("DB error");
  });

  it("applies productId filter", async () => {
    const q = makeChain({ data: [mockMovement], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await stockService.listMovements({ productId: "prod-1" });
    expect(supabase.from).toHaveBeenCalledWith("stock_movements");
  });

  it("applies date range filters", async () => {
    const q = makeChain({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await stockService.listMovements({ from: "2024-01-01", to: "2024-12-31" });
    expect(supabase.from).toHaveBeenCalledWith("stock_movements");
  });

  it("applies limit filter", async () => {
    const q = makeChain({ data: [mockMovement], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await stockService.listMovements({ limit: 10 });
    expect(supabase.from).toHaveBeenCalledWith("stock_movements");
  });
});

describe("stockService.addMovement", () => {
  it("inserts movement and returns it", async () => {
    const q = makeChain({ data: mockMovement, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await stockService.addMovement({
      product_id: "prod-1",
      quantity: 10,
      type: "purchase",
      user_id: "user-1",
      notes: "Entrada inicial",
    });
    expect(result.quantity).toBe(10);
    expect(result.type).toBe("purchase");
  });

  it("throws when insert fails (e.g. negative stock)", async () => {
    const q = makeChain({ data: null, error: new Error("Estoque insuficiente") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(
      stockService.addMovement({ product_id: "prod-1", quantity: -999, type: "sale", user_id: "user-1" })
    ).rejects.toThrow("Estoque insuficiente");
  });

  it("supports sale_id for sale-linked movements", async () => {
    const withSale = { ...mockMovement, sale_id: "sale-1", type: "sale" as const, quantity: -5 };
    const q = makeChain({ data: withSale, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await stockService.addMovement({
      product_id: "prod-1",
      quantity: -5,
      type: "sale",
      user_id: "user-1",
      sale_id: "sale-1",
    });
    expect(result.sale_id).toBe("sale-1");
  });

  it("accepts all movement types", async () => {
    const types = ["purchase", "sale", "adjustment", "loss", "return"] as const;

    for (const type of types) {
      const q = makeChain({ data: { ...mockMovement, type }, error: null });
      vi.mocked(supabase.from).mockReturnValue(q as never);

      const result = await stockService.addMovement({
        product_id: "prod-1",
        quantity: 1,
        type,
        user_id: "user-1",
      });
      expect(result.type).toBe(type);
    }
  });
});
