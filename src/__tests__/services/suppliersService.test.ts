import { describe, it, expect, vi, beforeEach } from "vitest";
import { suppliersService } from "@/services/suppliersService";
import type { Supplier } from "@/types/database";

const { supabase } = await import("@/lib/supabase");

const mockSupplier: Supplier = {
  id: "sup-1",
  name: "Gold Source",
  company_name: "Gold Source LLC",
  document: null,
  email: "gs@example.com",
  phone: "+1 555 0001",
  address: "123 Main St",
  city: "Miami",
  country: "EUA",
  notes: null,
  active: true,
  created_at: "2024-01-01T00:00:00Z",
};

function makeChain(result: { data?: unknown; error?: unknown }) {
  const chain: Record<string, unknown> = {};
  ["select", "eq", "order", "ilike", "update", "insert", "delete", "single"].forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.then = (cb: (v: unknown) => void) => Promise.resolve(result).then(cb);
  chain.catch = (cb: (e: unknown) => void) => Promise.resolve(result).catch(cb);
  return chain;
}

describe("suppliersService.list", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns suppliers array", async () => {
    const q = makeChain({ data: [mockSupplier], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await suppliersService.list();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Gold Source");
  });

  it("returns empty array when no suppliers", async () => {
    const q = makeChain({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await suppliersService.list();
    expect(result).toEqual([]);
  });

  it("throws on DB error", async () => {
    const q = makeChain({ data: null, error: new Error("DB error") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(suppliersService.list()).rejects.toThrow("DB error");
  });

  it("passes search filter when provided", async () => {
    const q = makeChain({ data: [mockSupplier], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await suppliersService.list("Gold");
    expect(supabase.from).toHaveBeenCalledWith("suppliers");
  });
});

describe("suppliersService.getById", () => {
  it("returns supplier when found", async () => {
    const q = makeChain({ data: mockSupplier, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await suppliersService.getById("sup-1");
    expect(result).toEqual(mockSupplier);
  });

  it("returns null on error", async () => {
    const q = makeChain({ data: null, error: new Error("not found") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await suppliersService.getById("bad-id");
    expect(result).toBeNull();
  });
});

describe("suppliersService.create", () => {
  it("inserts and returns new supplier", async () => {
    const q = makeChain({ data: mockSupplier, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const { id: _id, created_at: _ca, ...payload } = mockSupplier;
    const result = await suppliersService.create(payload);
    expect(result).toEqual(mockSupplier);
  });

  it("throws when insert fails", async () => {
    const q = makeChain({ data: null, error: new Error("Insert failed") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const { id: _id, created_at: _ca, ...payload } = mockSupplier;
    await expect(suppliersService.create(payload)).rejects.toThrow("Insert failed");
  });
});

describe("suppliersService.update", () => {
  it("updates and returns updated supplier", async () => {
    const updated = { ...mockSupplier, name: "New Name" };
    const q = makeChain({ data: updated, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await suppliersService.update("sup-1", { name: "New Name" });
    expect(result.name).toBe("New Name");
  });

  it("throws on update error", async () => {
    const q = makeChain({ data: null, error: new Error("Update failed") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(suppliersService.update("sup-1", { name: "X" })).rejects.toThrow("Update failed");
  });
});

describe("suppliersService.delete", () => {
  it("deletes successfully", async () => {
    const q = makeChain({ data: null, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(suppliersService.delete("sup-1")).resolves.toBeUndefined();
  });

  it("throws when delete fails", async () => {
    const q = makeChain({ data: null, error: new Error("Delete failed") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(suppliersService.delete("sup-1")).rejects.toThrow("Delete failed");
  });
});
