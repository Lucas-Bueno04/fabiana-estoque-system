import { useDeferredValue, useMemo, useState } from "react";
import {
  Plus, Search, FileText, Download, Eye, Link2,
  Calendar, ArrowDown, ArrowUp, ChevronDown,
  Receipt, X, ChevronLeft, ChevronRight, FileCode2, Image as ImageIcon
} from "lucide-react";
import { toast } from "sonner";
import { useInvoices, useDeleteInvoice } from "@/hooks/useInvoices";
import { useUsers } from "@/hooks/useUsers";
import { invoicesService, type InvoiceFileKind } from "@/services/invoicesService";
import { Checkbox } from "@/components/ui/Checkbox";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { ExportButton } from "@/components/ui/ExportButton";
import { Input } from "@/components/ui/Input";
import { DatePicker } from "@/components/ui/DatePicker";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { StatCard } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Modal";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, InvoiceCurrency, InvoiceType } from "@/types/database";
import { InvoiceFormModal } from "./InvoiceFormModal";
import { InvoicePreviewModal } from "./InvoicePreviewModal";
import { InvoiceProductsDrawer } from "./InvoiceProductsDrawer";

const FORMAT_LABELS: Record<InvoiceFileKind, string> = {
  pdf: "PDF",
  xml: "XML",
  image: "Imagem",
};

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function formatTotalsSub(brl: number, usd: number): string {
  const parts: string[] = [];
  if (brl > 0 || usd === 0) parts.push(formatCurrency(brl, "BRL"));
  if (usd > 0) parts.push(formatCurrency(usd, "USD"));
  return parts.join(" · ");
}

export function InvoicesView() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [userId, setUserId] = useState("");
  const [currency, setCurrency] = useState<"" | InvoiceCurrency>("");
  const [format, setFormat] = useState<"" | InvoiceFileKind>("");
  const [typeTab, setTypeTab] = useState<"all" | InvoiceType>("all");

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [formOpen, setFormOpen] = useState(false);
  const [createType, setCreateType] = useState<InvoiceType>("exit");
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [linkingInvoice, setLinkingInvoice] = useState<Invoice | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [exportingPdfs, setExportingPdfs] = useState(false);

  const { data: users = [] } = useUsers();
  const deleteMut = useDeleteInvoice();

  const { data: invoices = [], isLoading } = useInvoices({
    search: deferredSearch || undefined,
    from: from || undefined,
    to: to || undefined,
    userId: userId || undefined,
    currency: currency || undefined,
    format: format || undefined,
  });

  // KPIs calculados sobre os resultados atuais (antes da aba de tipo)
  const kpis = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const currentMonthLabel = `${MONTH_NAMES[now.getMonth()]} / ${now.getFullYear()}`;

    let entryCount = 0;
    let entryBrl = 0;
    let entryUsd = 0;
    let exitCount = 0;
    let exitBrl = 0;
    let exitUsd = 0;
    let monthCount = 0;

    for (const inv of invoices) {
      const invType: InvoiceType = inv.type ?? "exit";
      const val = Number(inv.amount) || 0;
      if (invType === "entry") {
        entryCount += 1;
        if (inv.currency === "BRL") entryBrl += val;
        else entryUsd += val;
      } else {
        exitCount += 1;
        if (inv.currency === "BRL") exitBrl += val;
        else exitUsd += val;
      }
      if (inv.issue_date.startsWith(currentMonthPrefix)) monthCount += 1;
    }

    return {
      totalCount: invoices.length,
      entryCount,
      entryBrl,
      entryUsd,
      exitCount,
      exitBrl,
      exitUsd,
      monthCount,
      currentMonthLabel,
    };
  }, [invoices]);

  const visibleInvoices = useMemo(() => {
    if (typeTab === "all") return invoices;
    return invoices.filter((inv) => (inv.type ?? "exit") === typeTab);
  }, [invoices, typeTab]);

  // Paginação
  const totalPages = Math.max(1, Math.ceil(visibleInvoices.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return visibleInvoices.slice(start, start + pageSize);
  }, [visibleInvoices, safePage, pageSize]);

  const hasActiveFilters = !!(search || from || to || userId || currency || format);

  function clearFilters() {
    setSearch("");
    setFrom("");
    setTo("");
    setUserId("");
    setCurrency("");
    setFormat("");
    setPage(1);
  }

  function toggleSelectAll() {
    if (paginated.every((inv) => selectedIds.has(inv.id)) && paginated.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginated.map((inv) => inv.id)));
    }
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function getExportRows(): Invoice[] {
    if (selectedIds.size > 0) {
      return visibleInvoices.filter((inv) => selectedIds.has(inv.id));
    }
    return visibleInvoices;
  }

  async function handleExportPdfs() {
    const rows = getExportRows();
    if (rows.length === 0) {
      toast.error("Nenhuma nota para exportar.");
      return;
    }

    const withPdf = rows.filter((inv) => !!inv.pdf_path);
    if (withPdf.length === 0) {
      toast.error("Nenhuma nota selecionada possui arquivo PDF anexado.");
      return;
    }

    setExportingPdfs(true);
    let downloaded = 0;
    let failed = 0;

    try {
      for (let i = 0; i < withPdf.length; i++) {
        const inv = withPdf[i];
        try {
          await invoicesService.downloadFile(
            inv.pdf_path!,
            inv.pdf_name ?? `NF-${inv.invoice_number}.pdf`
          );
          downloaded++;
          if (i < withPdf.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 180));
          }
        } catch {
          failed++;
        }
      }

      const skipped = rows.length - withPdf.length;
      if (failed > 0) {
        toast.warning(`${downloaded} PDF(s) baixado(s), ${failed} falharam.`);
      } else if (skipped > 0) {
        toast.success(`${downloaded} PDF(s) exportado(s) (${skipped} nota(s) sem PDF).`);
      } else {
        toast.success(
          downloaded === 1 ? "PDF exportado com sucesso." : `${downloaded} PDFs exportados com sucesso.`
        );
      }
    } finally {
      setExportingPdfs(false);
    }
  }

  async function handleQuickDownload(inv: Invoice, kind?: InvoiceFileKind) {
    const target =
      kind === "pdf" && inv.pdf_path
        ? { path: inv.pdf_path, name: inv.pdf_name ?? `${inv.invoice_number}.pdf` }
        : kind === "xml" && inv.xml_path
          ? { path: inv.xml_path, name: inv.xml_name ?? `${inv.invoice_number}.xml` }
          : kind === "image" && inv.image_path
            ? { path: inv.image_path, name: inv.image_name ?? `${inv.invoice_number}.png` }
            : inv.pdf_path
              ? { path: inv.pdf_path, name: inv.pdf_name ?? `${inv.invoice_number}.pdf` }
              : inv.xml_path
                ? { path: inv.xml_path, name: inv.xml_name ?? `${inv.invoice_number}.xml` }
                : inv.image_path
                  ? { path: inv.image_path, name: inv.image_name ?? `${inv.invoice_number}.png` }
                  : null;

    if (!target) {
      toast.error("Esta nota não possui arquivo anexado.");
      return;
    }

    try {
      await invoicesService.downloadFile(target.path, target.name);
    } catch {
      toast.error("Erro ao baixar arquivo.");
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMut.mutateAsync(deleteId);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteId);
        return next;
      });
      toast.success("Nota removida com sucesso.");
    } catch {
      toast.error("Erro ao remover nota.");
    }
    setDeleteId(null);
  }

  const userNameById = useMemo(
    () => Object.fromEntries(users.map((u) => [u.id, u.full_name])),
    [users]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Notas Fiscais</h1>
          <p className="text-xs text-gray-500">
            Central de notas fiscais de entrada (compras) e saída (vendas) · {visibleInvoices.length} {visibleInvoices.length === 1 ? "nota" : "notas"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton
            label={selectedIds.size > 0 ? `Exportar (${selectedIds.size})` : "Exportar PDF"}
            tooltip={
              selectedIds.size > 0
                ? `${selectedIds.size} ${selectedIds.size === 1 ? "nota" : "notas"}`
                : `${visibleInvoices.filter((i) => !!i.pdf_path).length} PDF(s)`
            }
            loading={exportingPdfs}
            onClick={handleExportPdfs}
          />

          {/* Botão Anexar Nota com opções Entrada / Saída */}
          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={createMenuOpen}
              onClick={() => setCreateMenuOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#d4a017] px-4 text-sm font-medium text-black transition-all hover:bg-[#e8b82a] focus:outline-none focus:ring-2 focus:ring-[#d4a017] focus:ring-offset-2 focus:ring-offset-[#0f0f0f]"
            >
              <Plus size={15} />
              <span>Anexar Nota</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${createMenuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {createMenuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setCreateMenuOpen(false)} />
                <div
                  role="menu"
                  className="group/menu absolute right-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-xl border border-[#2e2e30] bg-[#161618] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)] animate-fade-in"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCreateMenuOpen(false);
                      setEditing(null);
                      setCreateType("entry");
                      setFormOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-gray-200 transition-all duration-150 group-hover/menu:opacity-40 hover:!opacity-100 hover:bg-emerald-500/15 hover:text-emerald-300"
                  >
                    <ArrowDown size={14} className="text-emerald-400 flex-shrink-0" />
                    <span>Nota de Entrada (Compra)</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCreateMenuOpen(false);
                      setEditing(null);
                      setCreateType("exit");
                      setFormOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-gray-200 transition-all duration-150 group-hover/menu:opacity-40 hover:!opacity-100 hover:bg-[#d4a017]/15 hover:text-[#f5d061]"
                  >
                    <ArrowUp size={14} className="text-[#e8b82a] flex-shrink-0" />
                    <span>Nota de Saída (Venda)</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total de Notas"
          value={String(kpis.totalCount)}
          sub="Todos os documentos"
          icon={<Receipt size={18} />}
          accent
        />
        <StatCard
          label="Notas de Entrada"
          value={String(kpis.entryCount)}
          sub={formatTotalsSub(kpis.entryBrl, kpis.entryUsd)}
          icon={<ArrowDown size={18} className="text-emerald-400" />}
        />
        <StatCard
          label="Notas de Saída"
          value={String(kpis.exitCount)}
          sub={formatTotalsSub(kpis.exitBrl, kpis.exitUsd)}
          icon={<ArrowUp size={18} className="text-[#e8b82a]" />}
        />
        <StatCard
          label="Notas no Mês"
          value={String(kpis.monthCount)}
          sub={kpis.currentMonthLabel}
          icon={<Calendar size={18} />}
        />
      </div>

      {/* Abas rápidas: Todas / Entradas / Saídas */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setTypeTab("all"); setPage(1); }}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            typeTab === "all"
              ? "bg-[#e8b82a] text-black shadow-sm"
              : "border border-[#2a2a2c] bg-[#161618] text-gray-300 hover:border-[#3e3e42] hover:text-white"
          }`}
        >
          <Receipt size={13} />
          Todas ({kpis.totalCount})
        </button>
        <button
          type="button"
          onClick={() => { setTypeTab("entry"); setPage(1); }}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            typeTab === "entry"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "border border-[#2a2a2c] bg-[#161618] text-gray-300 hover:border-emerald-500/35 hover:text-emerald-300"
          }`}
        >
          <ArrowDown size={13} className="text-emerald-400" />
          Entradas ({kpis.entryCount})
        </button>
        <button
          type="button"
          onClick={() => { setTypeTab("exit"); setPage(1); }}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            typeTab === "exit"
              ? "bg-[#d4a017]/20 text-[#f5d061] border border-[#d4a017]/50"
              : "border border-[#2a2a2c] bg-[#161618] text-gray-300 hover:border-[#d4a017]/40 hover:text-[#f5d061]"
          }`}
        >
          <ArrowUp size={13} className="text-[#e8b82a]" />
          Saídas ({kpis.exitCount})
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-full sm:w-72">
            <Input
              placeholder="Buscar por número, chave, cliente ou fornecedor..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              leftIcon={<Search size={14} />}
            />
          </div>

          <div className="flex items-center gap-1.5">
            <DatePicker
              aria-label="Data inicial"
              value={from}
              onChange={(val) => { setFrom(val); setPage(1); }}
              placeholder="dd/mm/aaaa"
            />
            <span className="text-xs text-gray-500">até</span>
            <DatePicker
              aria-label="Data final"
              value={to}
              onChange={(val) => { setTo(val); setPage(1); }}
              placeholder="dd/mm/aaaa"
            />
          </div>

          <div className="w-32">
            <FilterSelect
              value={format}
              onChange={(val) => { setFormat(val as "" | InvoiceFileKind); setPage(1); }}
              options={[
                { value: "pdf", label: "PDF" },
                { value: "xml", label: "XML" },
                { value: "image", label: "Imagem" },
              ]}
              placeholder="Formato"
            />
          </div>

          <div className="w-28">
            <FilterSelect
              value={currency}
              onChange={(val) => { setCurrency(val as "" | InvoiceCurrency); setPage(1); }}
              options={[
                { value: "BRL", label: "BRL" },
                { value: "USD", label: "USD" },
              ]}
              placeholder="Moeda"
            />
          </div>

          <div className="w-40">
            <FilterSelect
              value={userId}
              onChange={(val) => { setUserId(val); setPage(1); }}
              options={users.map((u) => ({ value: u.id, label: u.full_name }))}
              placeholder="Usuário"
            />
          </div>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-gray-500">Filtros ativos:</span>
            {from && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-2.5 py-0.5 text-gray-300">
                De: {formatDate(from)}
                <button onClick={() => setFrom("")} className="text-gray-500 hover:text-white"><X size={11} /></button>
              </span>
            )}
            {to && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-2.5 py-0.5 text-gray-300">
                Até: {formatDate(to)}
                <button onClick={() => setTo("")} className="text-gray-500 hover:text-white"><X size={11} /></button>
              </span>
            )}
            {format && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-2.5 py-0.5 text-gray-300">
                Formato: {FORMAT_LABELS[format]}
                <button onClick={() => setFormat("")} className="text-gray-500 hover:text-white"><X size={11} /></button>
              </span>
            )}
            {currency && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-2.5 py-0.5 text-gray-300">
                Moeda: {currency}
                <button onClick={() => setCurrency("")} className="text-gray-500 hover:text-white"><X size={11} /></button>
              </span>
            )}
            {userId && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-2.5 py-0.5 text-gray-300">
                Usuário: {userNameById[userId] ?? "Selecionado"}
                <button onClick={() => setUserId("")} className="text-gray-500 hover:text-white"><X size={11} /></button>
              </span>
            )}
            <button
              onClick={clearFilters}
              className="ml-1 text-xs text-[#d4a017] hover:underline"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2a2a] bg-[#111]">
                <th className="w-12 px-3 py-3 text-center">
                  <div className="flex items-center justify-center">
                    <Checkbox
                      size="sm"
                      aria-label="Selecionar todas"
                      checked={paginated.length > 0 && paginated.every((inv) => selectedIds.has(inv.id))}
                      onChange={toggleSelectAll}
                    />
                  </div>
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Tipo</th>
                <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">NF / Nota</th>
                <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Série</th>
                <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Cliente / Fornecedor</th>
                <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Emissão</th>
                <th className="px-3 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Valor</th>
                <th className="px-3 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Produtos Vinculados</th>
                <th className="px-3 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Formatos</th>
                <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Usuário</th>
                <th className="px-3 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={11} className="py-12 text-center">
                    <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                  </td>
                </tr>
              )}
              {!isLoading && paginated.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-12 text-center">
                    <Receipt size={32} className="mx-auto mb-2 text-gray-700" />
                    <p className="text-sm text-gray-500">Nenhuma nota fiscal encontrada</p>
                  </td>
                </tr>
              )}
              {paginated.map((inv) => {
                const isSelected = selectedIds.has(inv.id);
                const isEntry = (inv.type ?? "exit") === "entry";
                return (
                  <tr
                    key={inv.id}
                    className={`border-b border-[#222] transition-colors hover:bg-[#1f1f1f] ${
                      isSelected ? "bg-[#d4a017]/5" : ""
                    }`}
                  >
                    <td className="px-3 py-3 text-center">
                      <div className="flex items-center justify-center">
                        <Checkbox
                          size="sm"
                          aria-label={`Selecionar nota ${inv.invoice_number}`}
                          checked={isSelected}
                          onChange={() => toggleSelectOne(inv.id)}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {isEntry ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                          <ArrowDown size={11} /> Entrada
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#d4a017]/30 bg-[#d4a017]/15 px-2 py-0.5 text-[11px] font-semibold text-[#e8b82a]">
                          <ArrowUp size={11} /> Saída
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-[#d4a017] flex-shrink-0" />
                        <span className="font-medium text-white tabular-nums">{inv.invoice_number}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-400 tabular-nums">{inv.series ?? "—"}</td>
                    <td className="px-3 py-3">
                      <p className="text-sm text-white truncate max-w-[200px]">{inv.client_name ?? "—"}</p>
                      {inv.sale?.sale_number && (
                        <p className="text-[11px] text-[#d4a017]/80">Venda {inv.sale.sale_number}</p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-400 tabular-nums">
                      {formatDate(inv.issue_date)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="font-medium text-white tabular-nums">
                          {formatCurrency(inv.amount, inv.currency)}
                        </span>
                        <span className="rounded bg-[#2a2a2a] px-1.5 py-0.5 text-[10px] font-medium text-gray-400">
                          {inv.currency}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {(() => {
                        const count = inv.linked_products?.length ?? 0;
                        const names = (inv.linked_products ?? [])
                          .map((lp) => `${lp.product?.name ?? "Produto"} (${lp.quantity} un)`)
                          .join(", ");
                        return count > 0 ? (
                          <button
                            type="button"
                            onClick={() => setLinkingInvoice(inv)}
                            title={names}
                            className="inline-flex items-center gap-1 rounded-full border border-[#d4a017]/35 bg-[#d4a017]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#e8b82a] transition-colors hover:border-[#e8b82a] hover:bg-[#d4a017]/20"
                          >
                            <Link2 size={11} />
                            {count} {count === 1 ? "produto" : "produtos"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setLinkingInvoice(inv)}
                            title="Clique para vincular produtos"
                            className="inline-flex items-center gap-1 rounded-full border border-[#2a2a2c] bg-[#161618] px-2.5 py-0.5 text-[11px] text-gray-500 transition-colors hover:border-[#3e3e42] hover:text-gray-300"
                          >
                            Sem vínculo
                          </button>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {inv.pdf_path && (
                          <button
                            onClick={() => setPreviewInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-medium text-red-400 border border-red-500/20 hover:bg-red-500/25 transition-colors"
                            title={inv.pdf_name ?? "Visualizar PDF"}
                          >
                            <FileText size={10} /> PDF
                          </button>
                        )}
                        {inv.xml_path && (
                          <button
                            onClick={() => handleQuickDownload(inv, "xml")}
                            className="inline-flex items-center gap-1 rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-400 border border-purple-500/20 hover:bg-purple-500/25 transition-colors"
                            title={inv.xml_name ?? "Baixar XML"}
                          >
                            <FileCode2 size={10} /> XML
                          </button>
                        )}
                        {inv.image_path && (
                          <button
                            onClick={() => setPreviewInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-medium text-blue-400 border border-blue-500/20 hover:bg-blue-500/25 transition-colors"
                            title={inv.image_name ?? "Visualizar imagem"}
                          >
                            <ImageIcon size={10} /> IMG
                          </button>
                        )}
                        {!inv.pdf_path && !inv.xml_path && !inv.image_path && (
                          <span className="text-xs text-gray-600">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-400 truncate max-w-[120px]">
                      {inv.profile?.full_name ?? "—"}
                    </td>
                    <td className="px-3 py-3">
                      <div className="relative flex items-center justify-end gap-1">
                        <button
                          onClick={() => setPreviewInvoice(inv)}
                          className="rounded-md p-1.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                          title="Visualizar"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => setLinkingInvoice(inv)}
                          className={`rounded-md p-1.5 transition-colors ${
                            linkingInvoice?.id === inv.id
                              ? "border border-[#d4a017]/60 bg-[#d4a017]/15 text-[#e8b82a]"
                              : "text-gray-500 hover:bg-[#2a2a2a] hover:text-[#e8b82a]"
                          }`}
                          title="Vincular produtos"
                          aria-label={`Vincular produtos à nota ${inv.invoice_number}`}
                        >
                          <Link2 size={14} />
                        </button>
                        <button
                          onClick={() => handleQuickDownload(inv)}
                          className="rounded-md p-1.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                          title="Baixar arquivo"
                        >
                          <Download size={14} />
                        </button>
                        <DeleteButton
                          aria-label={`Excluir nota ${inv.invoice_number}`}
                          onClick={() => setDeleteId(inv.id)}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        {visibleInvoices.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a2a2a] bg-[#111] px-4 py-2.5 text-xs text-gray-500">
            <span>
              {(safePage - 1) * pageSize + 1} – {Math.min(safePage * pageSize, visibleInvoices.length)} de {visibleInvoices.length} notas
            </span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span>Itens por página:</span>
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="rounded border border-[#2a2a2a] bg-[#1a1a1a] px-2 py-1 text-xs text-white focus:border-[#d4a017] focus:outline-none"
                >
                  {[15, 25, 50].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="rounded border border-[#2a2a2a] p-1 text-gray-400 hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30"
                  aria-label="Página anterior"
                >
                  <ChevronLeft size={13} />
                </button>
                <span className="px-2 text-white">
                  {safePage} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="rounded border border-[#2a2a2a] p-1 text-gray-400 hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30"
                  aria-label="Próxima página"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {formOpen && (
        <InvoiceFormModal
          key={editing?.id ?? `new-${createType}`}
          open={formOpen}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          invoice={editing}
          defaultType={createType}
        />
      )}
      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          invoices={visibleInvoices}
          onSelectInvoice={setPreviewInvoice}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
      {linkingInvoice && (
        <InvoiceProductsDrawer
          key={linkingInvoice.id}
          invoice={linkingInvoice}
          onClose={() => setLinkingInvoice(null)}
        />
      )}
      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Remover Nota Fiscal"
        message="Tem certeza que deseja remover esta nota fiscal e seus arquivos anexados?"
        confirmLabel="Remover"
        loading={deleteMut.isPending}
      />
    </div>
  );
}
