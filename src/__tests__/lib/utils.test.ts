import { describe, it, expect } from "vitest";
import { cn, formatCurrency, formatDate, formatDateTime, formatPercent, truncate } from "@/lib/utils";

describe("cn — class merging", () => {
  it("merges simple class strings", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("removes falsy values", () => {
    expect(cn("foo", false, null, undefined, "bar")).toBe("foo bar");
  });

  it("resolves Tailwind conflicts (last wins)", () => {
    // tailwind-merge: p-4 overrides p-2
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("handles conditional objects", () => {
    expect(cn("base", { active: true, disabled: false })).toBe("base active");
  });

  it("returns empty string when no valid classes", () => {
    expect(cn(false, null, undefined)).toBe("");
  });

  it("handles array syntax", () => {
    expect(cn(["foo", "bar"])).toBe("foo bar");
  });
});

describe("formatCurrency — USD", () => {
  it("formats zero", () => {
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("formats positive value", () => {
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
  });

  it("formats large value", () => {
    expect(formatCurrency(1000000)).toBe("$1,000,000.00");
  });

  it("formats value with many decimals (rounds to 2)", () => {
    expect(formatCurrency(9.999)).toBe("$10.00");
  });

  it("formats negative value", () => {
    expect(formatCurrency(-50)).toBe("-$50.00");
  });
});

describe("formatCurrency — BRL", () => {
  it("returns BRL-formatted string", () => {
    const result = formatCurrency(1000, "BRL");
    // BRL format: R$ 1.000,00 in pt-BR
    expect(result).toContain("1.000");
    expect(result).toContain("R$");
  });

  it("formats zero in BRL", () => {
    const result = formatCurrency(0, "BRL");
    expect(result).toContain("0,00");
  });
});

describe("formatDate", () => {
  it("formats ISO date string as dd/mm/yyyy", () => {
    expect(formatDate("2024-06-15")).toBe("15/06/2024");
  });

  it("formats Date object", () => {
    const d = new Date(2024, 0, 5); // Jan 5, 2024
    expect(formatDate(d)).toBe("05/01/2024");
  });

  it("formats end of year", () => {
    expect(formatDate("2023-12-31")).toBe("31/12/2023");
  });

  it("pads single-digit day and month with zero", () => {
    expect(formatDate("2024-01-01")).toBe("01/01/2024");
  });
});

describe("formatDateTime", () => {
  it("includes date and time", () => {
    const result = formatDateTime("2024-06-15T14:30:00");
    expect(result).toContain("15/06/2024");
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it("formats Date object with time", () => {
    const d = new Date(2024, 5, 15, 9, 5); // Jun 15 2024 09:05
    const result = formatDateTime(d);
    expect(result).toContain("15/06/2024");
  });
});

describe("formatPercent", () => {
  it("formats integer value", () => {
    expect(formatPercent(15)).toBe("15.0%");
  });

  it("formats decimal value", () => {
    expect(formatPercent(12.345)).toBe("12.3%");
  });

  it("formats zero", () => {
    expect(formatPercent(0)).toBe("0.0%");
  });

  it("formats 100%", () => {
    expect(formatPercent(100)).toBe("100.0%");
  });
});

describe("truncate", () => {
  it("returns string unchanged when shorter than limit", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("returns string unchanged when equal to limit", () => {
    expect(truncate("hello", 5)).toBe("hello");
  });

  it("truncates and appends ellipsis when longer", () => {
    expect(truncate("hello world", 5)).toBe("hello…");
  });

  it("truncates long text correctly", () => {
    const long = "a".repeat(100);
    const result = truncate(long, 20);
    expect(result).toHaveLength(21); // 20 chars + ellipsis
    expect(result.endsWith("…")).toBe(true);
  });

  it("handles empty string", () => {
    expect(truncate("", 5)).toBe("");
  });
});
