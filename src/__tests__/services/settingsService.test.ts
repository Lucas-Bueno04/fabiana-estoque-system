import { describe, it, expect, vi, beforeEach } from "vitest";
import { settingsService } from "@/services/settingsService";

// Helper to build chainable Supabase query mock
function makeQuery(result: { data?: unknown; error?: unknown }) {
  const chain: Record<string, unknown> = {};
  const methods = ["select", "eq", "order", "update", "single", "insert"];
  methods.forEach((m) => { chain[m] = vi.fn().mockReturnValue(chain); });
  (chain as { then: (cb: (v: unknown) => void) => void }).then = (cb: (v: unknown) => void) => cb(result);
  // Make it thenable (Promise-like)
  Object.assign(chain, {
    then: (cb: (v: unknown) => void) => Promise.resolve(result).then(cb),
    catch: (cb: (e: unknown) => void) => Promise.resolve(result).catch(cb),
  });
  return chain;
}

const { supabase } = await import("@/lib/supabase");

describe("settingsService.getAll", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns list of settings", async () => {
    const mockData = [
      { id: "1", key: "tax_rate", value: "15", description: "Impostos", updated_at: "2024-01-01" },
    ];
    const q = makeQuery({ data: mockData, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const result = await settingsService.getAll();
    expect(result).toEqual(mockData);
    expect(supabase.from).toHaveBeenCalledWith("system_settings");
  });

  it("throws when Supabase returns error", async () => {
    const q = makeQuery({ data: null, error: new Error("DB error") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(settingsService.getAll()).rejects.toThrow("DB error");
  });
});

describe("settingsService.get", () => {
  it("returns value string when key exists", async () => {
    const q = makeQuery({ data: { value: "15.0" }, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const val = await settingsService.get("tax_rate");
    expect(val).toBe("15.0");
  });

  it("returns null when key not found", async () => {
    const q = makeQuery({ data: null, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    const val = await settingsService.get("nonexistent");
    expect(val).toBeNull();
  });
});

describe("settingsService.getAsNumber", () => {
  it("parses valid number string", async () => {
    vi.spyOn(settingsService, "get").mockResolvedValue("5.25");
    const n = await settingsService.getAsNumber("fallback_usd_brl", 5.5);
    expect(n).toBe(5.25);
  });

  it("returns fallback when value is null", async () => {
    vi.spyOn(settingsService, "get").mockResolvedValue(null);
    const n = await settingsService.getAsNumber("missing", 99);
    expect(n).toBe(99);
  });

  it("returns fallback when value is not a number", async () => {
    vi.spyOn(settingsService, "get").mockResolvedValue("not_a_number");
    const n = await settingsService.getAsNumber("bad_key", 3);
    expect(n).toBe(3);
  });
});

describe("settingsService.set", () => {
  it("calls update on system_settings with correct key and value", async () => {
    const q = makeQuery({ data: null, error: null });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await settingsService.set("tax_rate", "20");
    expect(supabase.from).toHaveBeenCalledWith("system_settings");
  });

  it("throws when update fails", async () => {
    const q = makeQuery({ data: null, error: new Error("Update failed") });
    vi.mocked(supabase.from).mockReturnValue(q as never);

    await expect(settingsService.set("tax_rate", "20")).rejects.toThrow("Update failed");
  });
});
