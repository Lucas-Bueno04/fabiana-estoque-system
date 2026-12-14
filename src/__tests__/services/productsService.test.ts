import { describe, it, expect, vi, beforeEach } from "vitest";
import { productsService } from "@/services/productsService";
import type { Product } from "@/types/database";

const { supabase } = await import("@/lib/supabase");

const mockProduct: Product = {
  id: "prod-1",
  code: "J001",
  name: "Anel de Ouro",
  description: "Anel 18k",
  category: "Anéis",
  supplier_id: "sup-1",
  image_url: null,
  cost_usd: 100,
  markup: 2.5,
  price_usd: 250,
  stock_quantity: 10,
  min_stock: 5,
  status: "active",
  created_at: "2024-01-01T00:00:00Z",
};

function makeChain(result: { data?: unknown; error?: unknown }) {
  const chain: Record<string, unknown> = {};
  ["select", "eq", "order", "ilike", "update", "insert", "delete", "single", "filter", "in", "is", "gte", "lte", "not"].forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.then = (cb: (v: unknown) => void) => Promise.resolve(result).then(cb);
  chain.catch = (cb: (e: unknown) => void) => Promise.resolve(result).catch(cb);
  return chain;
}

describe("productsService.list", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns products array", async () => {
    const q = makeChain({ data: [mockProduct], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.list();
    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("J001");
  });

  it("returns empty array when no products match", async () => {
    const q = makeChain({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.list({ search: "notexist" });
    expect(result).toEqual([]);
  });

  it("throws on DB error", async () => {
    const q = makeChain({ data: null, error: new Error("DB error") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(productsService.list()).rejects.toThrow("DB error");
  });

  it("applies status filter", async () => {
    const q = makeChain({ data: [mockProduct], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await productsService.list({ status: "active" });
    expect(supabase.from).toHaveBeenCalledWith("products");
  });

  it("assigns created_by in bulk to selected products", async () => {
    const q = makeChain({ data: [{ id: "prod-1" }, { id: "prod-2" }], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const count = await productsService.assignCreatedBy(["prod-1", "prod-2"], "user-2", "admin-1");
    expect(count).toBe(2);
    expect(q.update).toHaveBeenCalledWith({ created_by: "user-2" });
    expect(q.in).toHaveBeenCalledWith("id", ["prod-1", "prod-2"]);
  });

  it("assigns created_by to all unassigned products", async () => {
    const q = makeChain({ data: [{ id: "prod-1" }], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const count = await productsService.assignCreatedByToUnassigned("user-2", "admin-1");
    expect(count).toBe(1);
    expect(q.update).toHaveBeenCalledWith({ created_by: "user-2" });
    expect(q.is).toHaveBeenCalledWith("created_by", null);
  });
});

describe("productsService.getById", () => {
  it("returns product when found", async () => {
    const q = makeChain({ data: mockProduct, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.getById("prod-1");
    expect(result).toEqual(mockProduct);
  });

  it("returns null when product not found", async () => {
    const q = makeChain({ data: null, error: new Error("not found") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.getById("bad-id");
    expect(result).toBeNull();
  });
});

describe("productsService.create", () => {
  it("creates and returns new product", async () => {
    const q = makeChain({ data: mockProduct, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.create({
      code: "J001",
      name: "Anel de Ouro",
      cost_usd: 100,
      markup: 2.5,
      min_stock: 5,
      status: "active",
    });
    expect(result.code).toBe("J001");
  });

  it("sends null (not empty string) for blank supplier, category and description", async () => {
    const q = makeChain({ data: mockProduct, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await productsService.create({
      code: "J001",
      name: "Anel de Ouro",
      supplier_id: "",
      category: "",
      description: "",
      cost_usd: 100,
      markup: 2.5,
      min_stock: 5,
      status: "active",
    });

    expect(q.insert).toHaveBeenCalledWith(
      expect.objectContaining({ supplier_id: null, category: null, description: null, stock_quantity: 0 })
    );
  });

  it("throws when insert fails", async () => {
    const q = makeChain({ data: null, error: new Error("Duplicate code") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(
      productsService.create({ code: "J001", name: "X", cost_usd: 0, markup: 1, min_stock: 0, status: "active" })
    ).rejects.toThrow("Duplicate code");
  });
});

describe("productsService.getLowStockProducts", () => {
  it("returns products where stock <= min_stock", async () => {
    const lowStock = { ...mockProduct, stock_quantity: 3, min_stock: 5 };
    const q = makeChain({ data: [lowStock, mockProduct], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.getLowStockProducts();
    expect(result).toHaveLength(1);
    expect(result[0].stock_quantity).toBe(3);
  });

  it("returns empty array when all products have sufficient stock", async () => {
    const okStock = { ...mockProduct, stock_quantity: 10, min_stock: 5 };
    const q = makeChain({ data: [okStock], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.getLowStockProducts();
    expect(result).toHaveLength(0);
  });

  it("includes products with zero stock", async () => {
    const zero = { ...mockProduct, stock_quantity: 0, min_stock: 5 };
    const q = makeChain({ data: [zero], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await productsService.getLowStockProducts();
    expect(result).toHaveLength(1);
    expect(result[0].stock_quantity).toBe(0);
  });
});

describe("productsService.uploadImage", () => {
  it("uploads file and returns public URL", async () => {
    const file = new File(["content"], "ring.jpg", { type: "image/jpeg" });

    const storageMock = {
      upload: vi.fn().mockResolvedValue({ error: null }),
      getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: "https://storage.example.com/prod-1.jpg" } }),
    };
    vi.mocked(supabase.storage.from).mockReturnValue(storageMock as never);

    const url = await productsService.uploadImage(file, "prod-1");
    expect(url).toBe("https://storage.example.com/prod-1.jpg");
    expect(storageMock.upload).toHaveBeenCalled();
  });

  it("throws when upload fails", async () => {
    const file = new File(["content"], "ring.jpg", { type: "image/jpeg" });

    const storageMock = {
      upload: vi.fn().mockResolvedValue({ error: new Error("Storage error") }),
      getPublicUrl: vi.fn(),
    };
    vi.mocked(supabase.storage.from).mockReturnValue(storageMock as never);

    await expect(productsService.uploadImage(file, "prod-1")).rejects.toThrow("Storage error");
  });
});
