import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StockView } from "@/views/Stock/StockView";
import * as AuthContext from "@/contexts/AuthContext";
import * as stockHook from "@/hooks/useStock";
import * as dashboardHook from "@/hooks/useDashboard";

const mockMovements = [
  {
    id: "mov-1",
    product_id: "prod-1",
    quantity: 10,
    type: "purchase" as const,
    user_id: "user-1",
    sale_id: null,
    notes: "Entrada inicial",
    created_at: "2024-01-01T10:00:00Z",
    product: { id: "prod-1", code: "J001", name: "Anel de Ouro" },
    profile: { id: "user-1", full_name: "Fabiana" },
  },
  {
    id: "mov-2",
    product_id: "prod-1",
    quantity: -3,
    type: "sale" as const,
    user_id: "user-1",
    sale_id: "sale-1",
    notes: "Venda VND-000001",
    created_at: "2024-01-02T14:00:00Z",
    product: { id: "prod-1", code: "J001", name: "Anel de Ouro" },
    profile: { id: "user-1", full_name: "Fabiana" },
  },
];

const mockLowStock = [
  { id: "prod-2", code: "J002", name: "Colar de Prata", stock_quantity: 2, min_stock: 5, status: "active" as const },
];

function mockAuth() {
  vi.spyOn(AuthContext, "useAuth").mockReturnValue({
    user: { id: "user-1" } as never,
    session: null,
    profile: { id: "user-1", role: "admin" as const, full_name: "Fabiana", email: "f@f.com", active: true, avatar_url: null, created_at: "2024-01-01" },
    loading: false,
    isAdmin: true,
    signIn: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  });
}

function renderView() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <StockView />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("StockView — renderização", () => {
  beforeEach(() => {
    mockAuth();
    vi.spyOn(stockHook, "useStockMovements").mockReturnValue({ data: mockMovements, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: mockLowStock } as never);
  });

  it("renders page title", () => {
    renderView();
    expect(screen.getByText("Controle de Estoque")).toBeInTheDocument();
  });

  it("shows registrar movimentação button", () => {
    renderView();
    expect(screen.getByText("Registrar Movimentação")).toBeInTheDocument();
  });

  it("renders tab buttons", () => {
    renderView();
    expect(screen.getByText("Movimentações")).toBeInTheDocument();
    expect(screen.getByText(/Alertas/)).toBeInTheDocument();
  });

  it("shows movement count in summary", () => {
    renderView();
    expect(screen.getByText(/2 movimentações/)).toBeInTheDocument();
  });
});

describe("StockView — lista de movimentações", () => {
  beforeEach(() => {
    mockAuth();
    vi.spyOn(stockHook, "useStockMovements").mockReturnValue({ data: mockMovements, isLoading: false } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: [] } as never);
  });

  it("shows product name in movements table", () => {
    renderView();
    expect(screen.getAllByText("Anel de Ouro")).toHaveLength(2);
  });

  it("shows movement type badges", () => {
    renderView();
    expect(screen.getByText("Compra")).toBeInTheDocument();
    expect(screen.getByText("Venda")).toBeInTheDocument();
  });

  it("shows username for each movement", () => {
    renderView();
    expect(screen.getAllByText("Fabiana")).toHaveLength(2);
  });

  it("shows positive quantity with up arrow for entry types", () => {
    renderView();
    expect(screen.getByText("10")).toBeInTheDocument();
  });
});

describe("StockView — aba de alertas", () => {
  beforeEach(() => {
    mockAuth();
    vi.spyOn(stockHook, "useStockMovements").mockReturnValue({ data: [], isLoading: false } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: mockLowStock } as never);
  });

  it("switches to alerts tab when clicked", () => {
    renderView();
    const alertTab = screen.getByText(/Alertas \(1\)/);
    fireEvent.click(alertTab);
    expect(screen.getByText("Colar de Prata")).toBeInTheDocument();
  });

  it("shows stock quantity in alert card", () => {
    renderView();
    fireEvent.click(screen.getByText(/Alertas/));
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});

describe("StockView — sem alertas", () => {
  it("shows 'Estoque OK' when no low stock", () => {
    mockAuth();
    vi.spyOn(stockHook, "useStockMovements").mockReturnValue({ data: [], isLoading: false } as never);
    vi.spyOn(dashboardHook, "useLowStockProducts").mockReturnValue({ data: [] } as never);

    renderView();
    fireEvent.click(screen.getByText(/Alertas \(0\)/));
    expect(screen.getByText("Nenhum alerta de estoque")).toBeInTheDocument();
  });
});
