import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnersView } from "@/views/Owners/OwnersView";
import * as AuthContext from "@/contexts/AuthContext";
import * as useOwnersHook from "@/hooks/useOwners";
import * as useProductsHook from "@/hooks/useProducts";

const mockOwners = [
  { id: "o-1", name: "FAME", notes: "Estoque próprio", active: true, created_at: "2026-01-01T00:00:00Z" },
  { id: "o-2", name: "ANA", notes: null, active: true, created_at: "2026-01-02T00:00:00Z" },
  { id: "o-3", name: "CIDA", notes: "Consignado", active: false, created_at: "2026-01-03T00:00:00Z" },
];

const mockProducts = [
  {
    id: "p-1",
    code: "AN1",
    name: "Anel Ouro",
    category: "Anéis",
    price_usd: 1000,
    stock_quantity: 1,
    owner_id: "o-1",
  },
  {
    id: "p-2",
    code: "BR1",
    name: "Brinco Rubi",
    category: "Brincos",
    price_usd: 2000,
    stock_quantity: 1,
    owner_id: "o-1",
  },
  {
    id: "p-3",
    code: "PL1",
    name: "Pulseira Diamante",
    category: "Pulseiras",
    price_usd: 500,
    stock_quantity: 1,
    owner_id: "o-2",
  },
];

function renderView() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <OwnersView />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("OwnersView", () => {
  beforeEach(() => {
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: { id: "u-1" } as never,
      session: null,
      profile: {
        id: "u-1",
        role: "admin",
        full_name: "Admin",
        email: "admin@fame.com",
        active: true,
        avatar_url: null,
        created_at: "2026-01-01",
      },
      loading: false,
      isAdmin: true,
      signIn: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });
    vi.spyOn(useOwnersHook, "useOwners").mockReturnValue({
      data: mockOwners,
      isLoading: false,
    } as never);
    vi.spyOn(useOwnersHook, "useDeleteOwner").mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({
      data: mockProducts,
      isLoading: false,
    } as never);
  });

  it("renders page header, KPIs and owners table", () => {
    renderView();
    expect(screen.getByText("Donos")).toBeInTheDocument();
    expect(screen.getByText("Total de Donos")).toBeInTheDocument();
    expect(screen.getByText("Total de Joias Vinculadas")).toBeInTheDocument();
    expect(screen.getByText("FAME")).toBeInTheDocument();
    expect(screen.getByText("ANA")).toBeInTheDocument();
    expect(screen.getByText("CIDA")).toBeInTheDocument();
    expect(screen.getByText("$3,500.00")).toBeInTheDocument();
  });

  it("filters owners by search and status", () => {
    renderView();
    const search = screen.getByPlaceholderText("Buscar por nome do dono...");
    fireEvent.change(search, { target: { value: "ANA" } });
    expect(screen.getByText("ANA")).toBeInTheDocument();
    expect(screen.queryByText("FAME")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "" } });
    const statusSelect = screen.getByLabelText("Status");
    fireEvent.change(statusSelect, { target: { value: "inactive" } });
    expect(screen.getByText("CIDA")).toBeInTheDocument();
    expect(screen.queryByText("FAME")).not.toBeInTheDocument();
  });

  it("opens the create owner drawer when clicking Cadastrar Dono", () => {
    renderView();
    fireEvent.click(screen.getByRole("button", { name: /Cadastrar Dono/i }));
    expect(screen.getByPlaceholderText("Ex.: FAME")).toBeInTheDocument();
  });
});
