import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

const { supabase } = await import("@/lib/supabase");

function TestComponent() {
  const { user, profile, loading, isAdmin } = useAuth();
  if (loading) return <div>Loading...</div>;
  return (
    <div>
      <span data-testid="user">{user ? user.id : "no-user"}</span>
      <span data-testid="role">{profile?.role ?? "no-role"}</span>
      <span data-testid="admin">{isAdmin ? "admin" : "not-admin"}</span>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <TestComponent />
    </AuthProvider>
  );
}

describe("AuthContext — estado inicial", () => {
  beforeEach(() => vi.clearAllMocks());

  it("starts with loading state", async () => {
    vi.mocked(supabase.auth.getSession).mockReturnValueOnce(new Promise(() => {})); // never resolves
    renderWithProvider();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows no-user when session is null", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    } as never);

    renderWithProvider();
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("no-user");
    });
  });
});

describe("AuthContext — usuário autenticado", () => {
  it("exposes user when session exists", async () => {
    const mockUser = { id: "user-123", email: "test@test.com" };
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null,
    } as never);

    const q = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      then: (cb: (v: unknown) => void) =>
        Promise.resolve({ data: { id: "user-123", role: "user", full_name: "Test", email: "test@test.com", active: true, avatar_url: null, created_at: "2024-01-01" }, error: null }).then(cb),
    };
    vi.mocked(supabase.from).mockReturnValue(q as never);

    renderWithProvider();
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("user-123");
    });
  });

  it("sets isAdmin=true when profile role is admin", async () => {
    const mockUser = { id: "admin-1", email: "admin@test.com" };
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null,
    } as never);

    const q = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      then: (cb: (v: unknown) => void) =>
        Promise.resolve({ data: { id: "admin-1", role: "admin", full_name: "Admin", email: "admin@test.com", active: true, avatar_url: null, created_at: "2024-01-01" }, error: null }).then(cb),
    };
    vi.mocked(supabase.from).mockReturnValue(q as never);

    renderWithProvider();
    await waitFor(() => {
      expect(screen.getByTestId("admin")).toHaveTextContent("admin");
    });
  });
});

describe("AuthContext — signIn", () => {
  function SignInTest() {
    const { signIn } = useAuth();
    return (
      <button onClick={() => signIn("test@test.com", "pass")}>Sign In</button>
    );
  }

  it("calls supabase.auth.signInWithPassword with correct args", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null }, error: null } as never);
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ data: {}, error: null } as never);

    render(<AuthProvider><SignInTest /></AuthProvider>);
    await waitFor(() => expect(screen.getByRole("button")).toBeInTheDocument());

    screen.getByRole("button").click();
    await waitFor(() => {
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "test@test.com",
        password: "pass",
      });
    });
  });

  it("returns error object on failed sign in", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null }, error: null } as never);
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
      data: {}, error: { message: "Invalid credentials" }
    } as never);

    let result: { error: Error | null } | undefined;
    function SignInCapture() {
      const { signIn } = useAuth();
      return <button onClick={async () => { result = await signIn("a@b.com", "wrong"); }}>Sign In</button>;
    }

    render(<AuthProvider><SignInCapture /></AuthProvider>);
    await waitFor(() => expect(screen.getByRole("button")).toBeInTheDocument());
    screen.getByRole("button").click();

    await waitFor(() => {
      expect(result?.error).toBeTruthy();
    });
  });
});

describe("AuthContext — signOut", () => {
  it("calls supabase.auth.signOut", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null }, error: null } as never);
    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null } as never);

    function SignOutTest() {
      const { signOut } = useAuth();
      return <button onClick={signOut}>Sign Out</button>;
    }

    render(<AuthProvider><SignOutTest /></AuthProvider>);
    await waitFor(() => expect(screen.getByRole("button")).toBeInTheDocument());

    screen.getByRole("button").click();
    await waitFor(() => {
      expect(supabase.auth.signOut).toHaveBeenCalled();
    });
  });
});
