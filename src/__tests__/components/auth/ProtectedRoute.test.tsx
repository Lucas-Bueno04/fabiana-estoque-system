import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import * as AuthContext from "@/contexts/AuthContext";

function renderWithRouter(ui: React.ReactNode, initialPath = "/") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Página de Login</div>} />
        <Route path="/" element={ui} />
        <Route path="/admin" element={
          <ProtectedRoute requireAdmin>
            <div>Área Admin</div>
          </ProtectedRoute>
        } />
      </Routes>
    </MemoryRouter>
  );
}

function mockAuth(overrides: Partial<ReturnType<typeof AuthContext.useAuth>>) {
  vi.spyOn(AuthContext, "useAuth").mockReturnValue({
    user: null,
    session: null,
    profile: null,
    loading: false,
    isAdmin: false,
    signIn: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    ...overrides,
  });
}

describe("ProtectedRoute — usuário não autenticado", () => {
  it("redirects to /login when user is null", () => {
    mockAuth({ user: null, loading: false });
    renderWithRouter(
      <ProtectedRoute><div>Conteúdo Protegido</div></ProtectedRoute>
    );
    expect(screen.getByText("Página de Login")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo Protegido")).not.toBeInTheDocument();
  });
});

describe("ProtectedRoute — usuário autenticado", () => {
  it("renders children when user is authenticated", () => {
    mockAuth({
      user: { id: "user-1" } as AuthContext.useAuth extends () => infer R ? R : never extends { user: infer U } ? U : never,
      profile: { id: "user-1", role: "user", full_name: "Test", email: "test@test.com", active: true, avatar_url: null, created_at: "2024-01-01" },
      loading: false,
    });
    renderWithRouter(
      <ProtectedRoute><div>Conteúdo Protegido</div></ProtectedRoute>
    );
    expect(screen.getByText("Conteúdo Protegido")).toBeInTheDocument();
  });
});

describe("ProtectedRoute — loading state", () => {
  it("shows loading spinner while loading", () => {
    mockAuth({ user: null, loading: true });
    renderWithRouter(
      <ProtectedRoute><div>Conteúdo</div></ProtectedRoute>
    );
    expect(screen.getByText("Carregando...")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo")).not.toBeInTheDocument();
  });
});

describe("ProtectedRoute — requireAdmin", () => {
  it("redirects non-admin user to / when requireAdmin=true", () => {
    mockAuth({
      user: { id: "user-1" } as never,
      profile: { id: "user-1", role: "user", full_name: "Test", email: "t@t.com", active: true, avatar_url: null, created_at: "2024-01-01" },
      loading: false,
      isAdmin: false,
    });
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/admin" element={
            <ProtectedRoute requireAdmin>
              <div>Área Admin</div>
            </ProtectedRoute>
          } />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.queryByText("Área Admin")).not.toBeInTheDocument();
    expect(screen.getByText("Home")).toBeInTheDocument();
  });

  it("renders admin area when user is admin", () => {
    mockAuth({
      user: { id: "admin-1" } as never,
      profile: { id: "admin-1", role: "admin", full_name: "Admin", email: "admin@t.com", active: true, avatar_url: null, created_at: "2024-01-01" },
      loading: false,
      isAdmin: true,
    });
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/admin" element={
            <ProtectedRoute requireAdmin>
              <div>Área Admin</div>
            </ProtectedRoute>
          } />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Área Admin")).toBeInTheDocument();
  });
});
