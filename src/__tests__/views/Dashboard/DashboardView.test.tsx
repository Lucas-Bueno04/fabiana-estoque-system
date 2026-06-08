import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DashboardView } from "@/views/Dashboard/DashboardView";
import * as dashboardHook from "@/hooks/useDashboard";

const mockStats = {
  total_revenue_usd: 15000,
  monthly_revenue_usd: 3500,
  annual_revenue_usd: 12000,
  total_profit_usd: 5000,
  monthly_profit_usd: 1200,
  total_sales_count: 42,
  avg_ticket_usd: 357.14,
};

function renderView() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <DashboardView />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("DashboardView — KPIs", () => {
  beforeEach(() => {
    vi.spyOn(dashboardHook, "useDashboardStats").mockReturnValue({ data: mockStats, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useMonthlyRevenue").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopSellers").mockReturnValue({ data: [] } as never);
  });

  it("renders Dashboard title", () => {
    renderView();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("renders KPI labels", () => {
    renderView();
    expect(screen.getByText("Receita Total")).toBeInTheDocument();
    expect(screen.getByText("Receita Mensal")).toBeInTheDocument();
    expect(screen.getByText("Lucro Total")).toBeInTheDocument();
    expect(screen.getByText("Ticket Médio")).toBeInTheDocument();
  });

  it("renders formatted revenue value", () => {
    renderView();
    expect(screen.getByText("$15,000.00")).toBeInTheDocument();
  });

  it("renders formatted monthly revenue", () => {
    renderView();
    expect(screen.getByText("$3,500.00")).toBeInTheDocument();
  });

  it("renders sale count in sub-text", () => {
    renderView();
    expect(screen.getByText("42 vendas")).toBeInTheDocument();
  });

  it("shows 'Estoque OK' when no low stock items", () => {
    renderView();
    expect(screen.getByText("Estoque OK")).toBeInTheDocument();
  });
});

describe("DashboardView — estado de carregamento", () => {
  it("shows — placeholders while stats loading", () => {
    vi.spyOn(dashboardHook, "useDashboardStats").mockReturnValue({ data: undefined, isLoading: true } as never);
    vi.spyOn(dashboardHook, "useMonthlyRevenue").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopSellers").mockReturnValue({ data: [] } as never);

    renderView();
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThan(0);
  });
});

describe("DashboardView — alertas de estoque", () => {
  it("shows low stock product names", () => {
    vi.spyOn(dashboardHook, "useDashboardStats").mockReturnValue({ data: mockStats, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useMonthlyRevenue").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({
      data: [
        { id: "p1", name: "Anel Crítico", stock_quantity: 1, min_stock: 5, code: "J001", status: "active" as const },
      ],
    } as never);
    vi.spyOn(dashboardHook, "useTopProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopSellers").mockReturnValue({ data: [] } as never);

    renderView();
    expect(screen.getByText("Anel Crítico")).toBeInTheDocument();
  });

  it("shows zero-stock badge for empty products", () => {
    vi.spyOn(dashboardHook, "useDashboardStats").mockReturnValue({ data: mockStats, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useMonthlyRevenue").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({
      data: [{ id: "p1", name: "Anel Zerado", stock_quantity: 0, min_stock: 5, code: "J001", status: "active" as const }],
    } as never);
    vi.spyOn(dashboardHook, "useTopProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopSellers").mockReturnValue({ data: [] } as never);

    renderView();
    expect(screen.getByText("Zerado")).toBeInTheDocument();
  });
});

describe("DashboardView — top products e sellers", () => {
  it("renders top product names", () => {
    vi.spyOn(dashboardHook, "useDashboardStats").mockReturnValue({ data: mockStats, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useMonthlyRevenue").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopProducts").mockReturnValue({
      data: [{ name: "Anel Top", quantity: 5, revenue: 1250 }],
    } as never);
    vi.spyOn(dashboardHook, "useTopSellers").mockReturnValue({ data: [] } as never);

    renderView();
    expect(screen.getByText("Anel Top")).toBeInTheDocument();
  });

  it("renders top seller names", () => {
    vi.spyOn(dashboardHook, "useDashboardStats").mockReturnValue({ data: mockStats, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useMonthlyRevenue").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopProducts").mockReturnValue({ data: [] } as never);
    vi.spyOn(dashboardHook, "useTopSellers").mockReturnValue({
      data: [{ name: "Fabiana", revenue: 5000, profit: 1500, count: 10 }],
    } as never);

    renderView();
    expect(screen.getByText("Fabiana")).toBeInTheDocument();
  });
});
