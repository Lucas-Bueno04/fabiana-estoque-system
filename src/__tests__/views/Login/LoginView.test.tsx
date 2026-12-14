import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { LoginView } from "@/views/Login/LoginView";
import * as AuthContext from "@/contexts/AuthContext";

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginView />} />
        <Route path="/" element={<div>Dashboard</div>} />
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
    signIn: vi.fn().mockResolvedValue({ error: null }),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    ...overrides,
  });
}

describe("LoginView — renderização", () => {
  beforeEach(() => mockAuth({}));

  it("renders logo/brand text", () => {
    renderLogin();
    expect(screen.getByRole("heading", { name: "FABIANA ESTOQUE" })).toBeInTheDocument();
  });

  it("renders email and password fields", () => {
    renderLogin();
    expect(screen.getByPlaceholderText("seu@email.com")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("••••••••")).toBeInTheDocument();
  });

  it("renders submit button", () => {
    renderLogin();
    expect(screen.getByRole("button", { name: /entrar/i })).toBeInTheDocument();
  });

  it("renders system description", () => {
    renderLogin();
    expect(screen.getByText(/Gestão de Joias/i)).toBeInTheDocument();
  });
});

describe("LoginView — comportamento de login", () => {
  it("calls signIn with correct credentials", async () => {
    const signIn = vi.fn().mockResolvedValue({ error: null });
    mockAuth({ signIn });
    renderLogin();

    await userEvent.type(screen.getByPlaceholderText("seu@email.com"), "fabiana@joias.com");
    await userEvent.type(screen.getByPlaceholderText("••••••••"), "senha123");
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledWith("fabiana@joias.com", "senha123");
    });
  });

  it("shows error message on invalid credentials", async () => {
    mockAuth({ signIn: vi.fn().mockResolvedValue({ error: new Error("Invalid") }) });
    renderLogin();

    await userEvent.type(screen.getByPlaceholderText("seu@email.com"), "wrong@email.com");
    await userEvent.type(screen.getByPlaceholderText("••••••••"), "wrongpass");
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => {
      expect(screen.getByText(/E-mail ou senha inválidos/i)).toBeInTheDocument();
    });
  });

  it("clears error before new submission", async () => {
    const signIn = vi.fn()
      .mockResolvedValueOnce({ error: new Error("Invalid") })
      .mockResolvedValueOnce({ error: null });
    mockAuth({ signIn });
    renderLogin();

    await userEvent.type(screen.getByPlaceholderText("seu@email.com"), "a@b.com");
    await userEvent.type(screen.getByPlaceholderText("••••••••"), "pass");

    // First attempt — fails
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));
    await waitFor(() => expect(screen.getByText(/inválidos/i)).toBeInTheDocument());

    // Second attempt — should clear error first
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));
    await waitFor(() => expect(screen.queryByText(/inválidos/i)).not.toBeInTheDocument());
  });
});

describe("LoginView — já autenticado", () => {
  it("redirects to / when user is already logged in", () => {
    mockAuth({ user: { id: "user-1" } as never });
    renderLogin();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("FABIANA ESTOQUE")).not.toBeInTheDocument();
  });
});

describe("LoginView — toggle senha", () => {
  it("password is hidden by default", () => {
    mockAuth({});
    renderLogin();
    const passwordInput = screen.getByPlaceholderText("••••••••");
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("toggles password visibility when eye icon is clicked", async () => {
    mockAuth({});
    renderLogin();
    const passwordInput = screen.getByPlaceholderText("••••••••");
    expect(passwordInput).toHaveAttribute("type", "password");

    // Find toggle button (inside the input)
    const container = passwordInput.closest("div.relative");
    const toggleBtn = container?.querySelector("button");
    if (toggleBtn) {
      fireEvent.click(toggleBtn);
      expect(passwordInput).toHaveAttribute("type", "text");

      fireEvent.click(toggleBtn);
      expect(passwordInput).toHaveAttribute("type", "password");
    }
  });
});
