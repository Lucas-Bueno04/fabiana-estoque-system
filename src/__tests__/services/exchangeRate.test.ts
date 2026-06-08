import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchUsdBrlRate } from "@/services/exchangeRate";

describe("fetchUsdBrlRate", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the bid rate from the API on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ USDBRL: { bid: "5.2345" } }),
    }));

    const rate = await fetchUsdBrlRate();
    expect(rate).toBe(5.2345);
  });

  it("returns 0 when the API responds with !ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    const rate = await fetchUsdBrlRate();
    expect(rate).toBe(0);
  });

  it("returns 0 when fetch throws (network error)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network error")));

    const rate = await fetchUsdBrlRate();
    expect(rate).toBe(0);
  });

  it("parses string bid correctly", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ USDBRL: { bid: "6.00" } }),
    }));

    const rate = await fetchUsdBrlRate();
    expect(rate).toBe(6.0);
    expect(typeof rate).toBe("number");
  });

  it("calls the correct awesome API endpoint", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ USDBRL: { bid: "5.0" } }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchUsdBrlRate();
    expect(mockFetch).toHaveBeenCalledWith(
      "https://economia.awesomeapi.com.br/last/USD-BRL"
    );
  });
});
