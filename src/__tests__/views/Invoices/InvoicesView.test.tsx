import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { InvoicesView } from "@/views/Invoices/InvoicesView";
import * as AuthContext from "@/contexts/AuthContext";
import * as useInvoicesHook from "@/hooks/useInvoices";
import * as useUsersHook from "@/hooks/useUsers";
import * as useSalesHook from "@/hooks/useSales";
import type { Invoice } from "@/types/database";

const mockInvoices: Invoice[] = [
  {
    id: "inv-1",
    invoice_number: "000123",
    series: "001",
    access_key: "35261234567890123456789012345678901234567890",
    issue_date: "2026-12-14",
    client_name: "Ourivesaria Paulista",
    amount: 12519,
    currency: "BRL",
    status: "authorized",
    sale_id: "sale-1",
    user_id: "u1",
    pdf_path: "inv-1/pdf.pdf",
    pdf_name: "NF_000123.pdf",
    xml_path: "inv-1/xml.xml",
    xml_name: "NF_000123.xml",
    image_path: null,
    image_name: null,
    notes: null,
    created_at: "2026-12-14T10:24:00Z",
    profile: { id: "u1", full_name: "Fabiana" },
    sale: { id: "sale-1", sale_number: "VND-001001", client_name: "Ourivesaria Paulista", total_usd: 2000, total_brl: 12519 },
  },
  {
    id: "inv-2",
    invoice_number: "000124",
    series: "001",
    access_key: null,
    issue_date: "2026-12-13",
    client_name: "Gold Source USA",
    amount: 8346,
    currency: "USD",
    status: "pending",
    sale_id: null,
    user_id: "u1",
    pdf_path: "inv-2/pdf.pdf",
    pdf_name: "INV_124.pdf",
    xml_path: null,
    xml_name: null,
    image_path: null,
    image_name: null,
    notes: null,
    created_at: "2026-12-13T15:17:00Z",
    profile: { id: "u1", full_name: "Fabiana" },
  },
];

function renderView() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <InvoicesView />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("InvoicesView", () => {
  beforeEach(() => {
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: { id: "u1" } as never,
      session: null,
      profile: {
        id: "u1",
        role: "admin",
        full_name: "Fabiana",
        email: "f@fame.com",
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
    vi.spyOn(useInvoicesHook, "useInvoices").mockReturnValue({
      data: mockInvoices,
      isLoading: false,
    } as never);
    vi.spyOn(useInvoicesHook, "useDeleteInvoice").mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    vi.spyOn(useUsersHook, "useUsers").mockReturnValue({
      data: [{ id: "u1", full_name: "Fabiana" }],
    } as never);
    vi.spyOn(useSalesHook, "useSales").mockReturnValue({
      data: [],
    } as never);
  });

  it("renders header, KPIs and invoice rows", () => {
    renderView();
    expect(screen.getByText("Notas Fiscais")).toBeInTheDocument();
    expect(screen.getByText("000123")).toBeInTheDocument();
    expect(screen.getByText("000124")).toBeInTheDocument();
    expect(screen.getByText("Ourivesaria Paulista")).toBeInTheDocument();
    expect(screen.getByText("Gold Source USA")).toBeInTheDocument();
    expect(screen.getByText("Venda VND-001001")).toBeInTheDocument();
  });

  it("opens attach invoice modal for entry or exit when clicking Anexar Nota", () => {
    renderView();
    fireEvent.click(screen.getByRole("button", { name: /Anexar Nota/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Nota de Entrada/i }));
    expect(screen.getByText("Anexar Nota de Entrada")).toBeInTheDocument();
  });

  it("shows empty state when there are no invoices", () => {
    vi.spyOn(useInvoicesHook, "useInvoices").mockReturnValue({
      data: [],
      isLoading: false,
    } as never);
    renderView();
    expect(screen.getByText("Nenhuma nota fiscal encontrada")).toBeInTheDocument();
  });
});
