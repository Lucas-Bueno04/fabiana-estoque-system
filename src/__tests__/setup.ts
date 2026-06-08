import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock Supabase globally so no real network calls are made
vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      admin: {
        inviteUserByEmail: vi.fn(),
      },
    },
    from: vi.fn().mockReturnThis(),
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn().mockResolvedValue({ error: null }),
        getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: "https://example.com/image.jpg" } }),
      }),
    },
    rpc: vi.fn(),
  },
}));

// Silence console.warn in tests
vi.spyOn(console, "warn").mockImplementation(() => {});
