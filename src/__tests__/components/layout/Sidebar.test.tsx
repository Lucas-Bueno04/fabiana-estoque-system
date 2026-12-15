import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import * as AuthContext from "@/contexts/AuthContext";

function mockAuth(isAdmin: boolean) {
  vi.spyOn(AuthContext, "useAuth").mockReturnValue({
    user: null, session: null,
    profile: { id: "u1", role: isAdmin ? "admin" : "user", full_name: "Test", email: "t@t.com", active: true, avatar_url: null, created_at: "2024-01-01" },
    loading: false, isAdmin,
    signIn: vi.fn(), signOut: vi.fn(), refreshProfile: vi.fn(),
  });
}

function renderSidebar(collapsed = false) {
  const onToggle = vi.fn();
  render(
    <MemoryRouter>
      <Sidebar collapsed={collapsed} onToggle={onToggle} />
    </MemoryRouter>
  );
  return { onToggle };
}

describe("Sidebar — navegação para usuário comum", () => {
  beforeEach(() => mockAuth(false));

  it("renders brand logo text when expanded", () => {
    renderSidebar(false);
    expect(screen.getByText("ESTOQUE")).toBeInTheDocument();
  });

  it("renders standard nav items", () => {
    renderSidebar(false);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Estoque de Joias")).toBeInTheDocument();
    expect(screen.getByText("Donos")).toBeInTheDocument();
    expect(screen.getByText("Fornecedores / Fonte")).toBeInTheDocument();
    expect(screen.getByText("Movimentações")).toBeInTheDocument();
    expect(screen.getByText("Notas Fiscais")).toBeInTheDocument();
    expect(screen.getByText("Relatórios")).toBeInTheDocument();
  });

  it("shows all nav items to all authenticated users (no role distinction)", () => {
    renderSidebar(false);
    expect(screen.getByText("Financeiro")).toBeInTheDocument();
    expect(screen.getByText("Usuários")).toBeInTheDocument();
    expect(screen.getByText("Config.")).toBeInTheDocument();
  });
});

describe("Sidebar — navegação para administrador", () => {
  beforeEach(() => mockAuth(true));

  it("shows admin-only items for admin user", () => {
    renderSidebar(false);
    expect(screen.getByText("Financeiro")).toBeInTheDocument();
    expect(screen.getByText("Usuários")).toBeInTheDocument();
    expect(screen.getByText("Config.")).toBeInTheDocument();
  });
});

describe("Sidebar — modo recolhido", () => {
  beforeEach(() => mockAuth(false));

  it("hides label text when collapsed", () => {
    renderSidebar(true);
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Produtos")).not.toBeInTheDocument();
  });

  it("hides brand text when collapsed", () => {
    renderSidebar(true);
    expect(screen.queryByText("FAME")).not.toBeInTheDocument();
  });
});

describe("Sidebar — toggle button", () => {
  beforeEach(() => mockAuth(false));

  it("calls onToggle when toggle button is clicked", () => {
    const onToggle = vi.fn();
    render(
      <MemoryRouter>
        <Sidebar collapsed={false} onToggle={onToggle} />
      </MemoryRouter>
    );
    const toggleBtn = screen.getByTitle("Recolher");
    fireEvent.click(toggleBtn);
    expect(onToggle).toHaveBeenCalled();
  });

  it("shows expand title when collapsed", () => {
    renderSidebar(true);
    expect(screen.getByTitle("Expandir")).toBeInTheDocument();
  });

  it("shows collapse title when expanded", () => {
    renderSidebar(false);
    expect(screen.getByTitle("Recolher")).toBeInTheDocument();
  });
});
