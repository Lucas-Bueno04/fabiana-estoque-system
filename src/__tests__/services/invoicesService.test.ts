import { describe, it, expect, vi, beforeEach } from "vitest";
import { invoicesService, detectInvoiceFileKind } from "@/services/invoicesService";
import type { Invoice } from "@/types/database";

const { supabase } = await import("@/lib/supabase");

const mockInvoice: Invoice = {
  id: "inv-1",
  invoice_number: "000123",
  series: "001",
  access_key: "35261234567890123456789012345678901234567890",
  issue_date: "2026-12-14",
  client_name: "Ourivesaria Paulista",
  amount: 12519,
  currency: "BRL",
  status: "authorized",
  sale_id: "sale-1",
  user_id: "user-1",
  pdf_path: "inv-1/pdf.pdf",
  pdf_name: "NF_000123.pdf",
  xml_path: "inv-1/xml.xml",
  xml_name: "NF_000123.xml",
  image_path: null,
  image_name: null,
  notes: "Nota teste",
  created_at: "2026-12-14T10:24:00Z",
  profile: { id: "user-1", full_name: "Fabiana" },
  sale: { id: "sale-1", sale_number: "VND-001001", client_name: "Ourivesaria Paulista", total_usd: 2000, total_brl: 12519 },
};

function makeChain(result: { data?: unknown; error?: unknown }) {
  const chain: Record<string, unknown> = {};
  ["select", "eq", "gte", "lte", "not", "order", "update", "insert", "delete", "single"].forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.then = (cb: (v: unknown) => void) => Promise.resolve(result).then(cb);
  chain.catch = (cb: (e: unknown) => void) => Promise.resolve(result).catch(cb);
  return chain;
}

describe("detectInvoiceFileKind", () => {
  it("detects pdf, xml and image files", () => {
    expect(detectInvoiceFileKind(new File(["x"], "nota.pdf", { type: "application/pdf" }))).toBe("pdf");
    expect(detectInvoiceFileKind(new File(["<x/>"], "nota.xml", { type: "application/xml" }))).toBe("xml");
    expect(detectInvoiceFileKind(new File(["x"], "recibo.png", { type: "image/png" }))).toBe("image");
    expect(detectInvoiceFileKind(new File(["x"], "planilha.csv", { type: "text/csv" }))).toBeNull();
  });
});

describe("invoicesService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists invoices and filters by search term", async () => {
    const q = makeChain({ data: [mockInvoice], error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const all = await invoicesService.list();
    expect(all).toHaveLength(1);
    expect(all[0].invoice_number).toBe("000123");

    const matched = await invoicesService.list({ search: "Paulista" });
    expect(matched).toHaveLength(1);

    const unmatched = await invoicesService.list({ search: "inexistente" });
    expect(unmatched).toHaveLength(0);
  });

  it("throws on DB error", async () => {
    const q = makeChain({ data: null, error: new Error("DB fail") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(invoicesService.list()).rejects.toThrow("DB fail");
  });

  it("creates an invoice", async () => {
    const q = makeChain({ data: mockInvoice, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const created = await invoicesService.create(
      {
        invoice_number: "000123",
        issue_date: "2026-12-14",
        amount: 12519,
        currency: "BRL",
        status: "authorized",
      },
      "user-1"
    );

    expect(created.id).toBe("inv-1");
    expect(supabase.from).toHaveBeenCalledWith("invoices");
  });

  it("rejects files over 10MB on uploadFile", async () => {
    const bigFile = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "huge.pdf", {
      type: "application/pdf",
    });
    await expect(invoicesService.uploadFile(bigFile, "inv-1", "pdf")).rejects.toThrow(
      "Arquivo muito grande"
    );
  });
});
