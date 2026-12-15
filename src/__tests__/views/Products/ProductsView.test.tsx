import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ProductsView } from "@/views/Products/ProductsView";
import * as AuthContext from "@/contexts/AuthContext";
import * as useProductsHook from "@/hooks/useProducts";

const mockProducts = [
  {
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
    status: "active" as const,
    owner_id: "owner-1",
    created_by: "admin-1",
    created_at: "2024-01-01T00:00:00Z",
    supplier: { name: "Gold Source" },
    owner: { id: "owner-1", name: "FABI" },
    creator: { id: "admin-1", full_name: "Fabiana" },
  },
  {
    id: "prod-2",
    code: "J002",
    name: "Colar de Prata",
    description: null,
    category: "Colares",
    supplier_id: null,
    image_url: null,
    cost_usd: 50,
    markup: 2.0,
    price_usd: 100,
    stock_quantity: 2,
    min_stock: 5,
    status: "active" as const,
    owner_id: null,
    created_by: null,
    created_at: "2024-01-02T00:00:00Z",
    supplier: null,
    owner: null,
    creator: null,
  },
];

function mockAuth(isAdmin = true) {
  vi.spyOn(AuthContext, "useAuth").mockReturnValue({
    user: { id: "admin-1" } as never,
    session: null,
    profile: { id: "admin-1", role: isAdmin ? "admin" : "user", full_name: "Test", email: "t@t.com", active: true, avatar_url: null, created_at: "2024-01-01" },
    loading: false,
    isAdmin,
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
        <ProductsView />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("ProductsView — renderização", () => {
  beforeEach(() => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({
      data: mockProducts,
      isLoading: false,
    } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
  });

  it("renders page title", () => {
    renderView();
    expect(screen.getByText("Estoque de Joias")).toBeInTheDocument();
  });

  it("renders product names from data", () => {
    renderView();
    expect(screen.getByText("Anel de Ouro")).toBeInTheDocument();
    expect(screen.getByText("Colar de Prata")).toBeInTheDocument();
  });

  it("renders product codes", () => {
    renderView();
    expect(screen.getByText("J001")).toBeInTheDocument();
    expect(screen.getByText("J002")).toBeInTheDocument();
  });

  it("shows count of products", () => {
    renderView();
    expect(screen.getByText("2 produtos encontrados")).toBeInTheDocument();
  });

  it("shows 'Novo Produto' button for admin", () => {
    renderView();
    expect(screen.getByText("Novo Produto")).toBeInTheDocument();
  });

  it("hides 'Novo Produto' button for non-admin", () => {
    mockAuth(false);
    renderView();
    expect(screen.queryByText("Novo Produto")).not.toBeInTheDocument();
  });
});

describe("ProductsView — estado de carregamento", () => {
  it("shows spinner when loading", () => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({
      data: [],
      isLoading: true,
    } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderView();
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });
});

describe("ProductsView — estado vazio", () => {
  it("shows empty state message when no products", () => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({ data: [], isLoading: false } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderView();
    expect(screen.getByText("Nenhum produto encontrado")).toBeInTheDocument();
  });
});

describe("ProductsView — indicadores de estoque", () => {
  beforeEach(() => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({ data: mockProducts, isLoading: false } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
  });

  it("highlights low stock product in red", () => {
    renderView();
    // prod-2 has stock=2, min=5 → low stock → red text
    const stockCells = document.querySelectorAll(".text-red-400");
    expect(stockCells.length).toBeGreaterThan(0);
  });

  it("shows normal stock product in green", () => {
    renderView();
    // prod-1 has stock=10, min=5 → ok → green text
    const greenCells = document.querySelectorAll(".text-green-400");
    expect(greenCells.length).toBeGreaterThan(0);
  });
});

describe("ProductsView — filtros", () => {
  beforeEach(() => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({ data: mockProducts, isLoading: false } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
  });

  it("renders status filter buttons", () => {
    renderView();
    expect(screen.getByText("Todos")).toBeInTheDocument();
    expect(screen.getByText("Ativos")).toBeInTheDocument();
    expect(screen.getByText("Inativos")).toBeInTheDocument();
  });

  it("renders search input", () => {
    renderView();
    expect(screen.getByPlaceholderText("Buscar produto...")).toBeInTheDocument();
  });
});

describe("ProductsView — exclusão", () => {
  it("shows confirmation dialog when delete is clicked", async () => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({ data: mockProducts, isLoading: false } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderView();
    const deleteButtons = document.querySelectorAll('button[title="Excluir"]');
    fireEvent.click(deleteButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("Excluir Produto")).toBeInTheDocument();
    });
  });
});

describe("ProductsView — responsável pelo cadastro e paginação", () => {
  beforeEach(() => {
    mockAuth(true);
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({ data: mockProducts, isLoading: false } as never);
    vi.spyOn(useProductsHook, "useDeleteProduct").mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
  });

  it("displays owner name and unassigned indicator", () => {
    renderView();
    expect(screen.getByText("FABI")).toBeInTheDocument();
    expect(screen.getByText("Sem dono")).toBeInTheDocument();
  });

  it("does not render bulk assign unassigned button", () => {
    renderView();
    expect(screen.queryByText("Definir dono em massa")).not.toBeInTheDocument();
  });

  it("paginates products and allows selecting up to 100 per page", () => {
    const manyProducts = Array.from({ length: 55 }, (_, idx) => ({
      ...mockProducts[0],
      id: `prod-${idx + 1}`,
      code: `J${String(idx + 1).padStart(3, "0")}`,
      name: `Joia ${idx + 1}`,
    }));
    vi.spyOn(useProductsHook, "useProducts").mockReturnValue({ data: manyProducts, isLoading: false } as never);

    renderView();
    // Padrão: 50 por página
    expect(screen.getByText("1 – 50 de 55 produtos")).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    // Avança para página 2
    fireEvent.click(screen.getByLabelText("Próxima página"));
    expect(screen.getByText("51 – 55 de 55 produtos")).toBeInTheDocument();

    // Troca para 100 por página (exibe todos os 55 na página 1)
    fireEvent.change(screen.getByLabelText("Itens por página"), { target: { value: "100" } });
    expect(screen.getByText("1 – 55 de 55 produtos")).toBeInTheDocument();
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });
});
