import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Gem,
  DollarSign,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import { useOwners, useDeleteOwner } from "@/hooks/useOwners";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { OwnerFormDrawer } from "./OwnerFormDrawer";
import { formatCurrency } from "@/lib/utils";
import type { Owner } from "@/types/database";
import { toast } from "sonner";

type SortKey = "name" | "count" | "value";
type SortDir = "asc" | "desc";

interface OwnerWithStats extends Owner {
  productsCount: number;
  stockValueUsd: number;
  categorySummary: string;
}

function buildCategorySummary(catCounts: Map<string, number>): string {
  if (catCounts.size === 0) return "Nenhuma joia vinculada";
  const sorted = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 2);
  const restCount = sorted.slice(2).reduce((sum, [, c]) => sum + c, 0);
  const parts = top.map(([cat, count]) => `${cat}: ${count}`);
  if (restCount > 0) parts.push(`Outros: ${restCount}`);
  return parts.join(" | ");
}

export function OwnersView() {
  const navigate = useNavigate();
  const { data: owners = [], isLoading: loadingOwners } = useOwners();
  const { data: products = [], isLoading: loadingProducts } = useProducts();
  const deleteMut = useDeleteOwner();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const [sortKey, setSortKey] = useState<SortKey>("count");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Owner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Owner | null>(null);

  const isLoading = loadingOwners || loadingProducts;

  const ownersWithStats = useMemo<OwnerWithStats[]>(() => {
    const statsByOwner = new Map<
      string,
      { count: number; value: number; cats: Map<string, number> }
    >();

    for (const p of products) {
      const oid = p.owner_id;
      if (!oid) continue;
      const cur = statsByOwner.get(oid) ?? { count: 0, value: 0, cats: new Map() };
      cur.count += 1;
      cur.value += (Number(p.price_usd) || 0) * Math.max(Number(p.stock_quantity) || 0, 1);
      const cat = p.category?.trim() || "Sem categoria";
      cur.cats.set(cat, (cur.cats.get(cat) ?? 0) + 1);
      statsByOwner.set(oid, cur);
    }

    return owners.map((o) => {
      const st = statsByOwner.get(o.id);
      return {
        ...o,
        productsCount: st?.count ?? 0,
        stockValueUsd: st?.value ?? 0,
        categorySummary: buildCategorySummary(st?.cats ?? new Map()),
      };
    });
  }, [owners, products]);

  const totals = useMemo(() => {
    let linkedCount = 0;
    let totalValue = 0;
    for (const o of ownersWithStats) {
      linkedCount += o.productsCount;
      totalValue += o.stockValueUsd;
    }
    return {
      ownersCount: owners.length,
      linkedCount,
      totalValue,
    };
  }, [owners.length, ownersWithStats]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = ownersWithStats.filter((o) => {
      if (statusFilter === "active" && !o.active) return false;
      if (statusFilter === "inactive" && o.active) return false;
      if (term) {
        const hay = `${o.name} ${o.notes ?? ""}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1;
      if (sortKey === "name") return a.name.localeCompare(b.name, "pt-BR") * mul;
      if (sortKey === "value") return (a.stockValueUsd - b.stockValueUsd) * mul;
      return (a.productsCount - b.productsCount) * mul;
    });
  }, [ownersWithStats, search, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  function handleNew() {
    setEditing(null);
    setDrawerOpen(true);
  }

  function handleEdit(owner: Owner) {
    setEditing(owner);
    setDrawerOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Dono "${deleteTarget.name}" excluído.`);
    } catch {
      toast.error("Erro ao excluir dono.");
    }
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] text-gray-300">
            <Users size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white leading-tight">Donos</h1>
            <p className="text-xs text-gray-500">
              Cadastre e gerencie os donos das joias do estoque.
            </p>
          </div>
        </div>
        <Button icon={<Plus size={15} />} onClick={handleNew}>
          Cadastrar Dono
        </Button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-[#d4a017]/50 bg-[#1a1a1a] p-4 shadow-[0_0_24px_-12px_rgba(212,160,23,0.35)]">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-[#d4a017]/30 bg-[#d4a017]/10 text-[#e8b82a]">
            <Users size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-400">Total de Donos</p>
            <p className="text-2xl font-bold text-white tabular-nums">{totals.ownersCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-[#d4a017]/20 bg-[#d4a017]/10 text-[#e8b82a]">
            <Gem size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-400">Total de Joias Vinculadas</p>
            <p className="text-2xl font-bold text-white tabular-nums">{totals.linkedCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-green-500/20 bg-green-500/10 text-green-400">
            <DollarSign size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-400">Valor Total em Estoque (USD)</p>
            <p className="text-2xl font-bold text-white tabular-nums">
              {formatCurrency(totals.totalValue)}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Buscar por nome do dono..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            leftIcon={<Search size={14} />}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="owners-status-filter" className="text-[11px] font-medium text-gray-400">
            Status
          </label>
          <select
            id="owners-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "" | "active" | "inactive");
              setPage(1);
            }}
            className="h-9 min-w-[140px] rounded-md border border-[#2a2a2a] bg-[#1a1a1a] px-3 text-xs text-white focus:border-[#d4a017] focus:outline-none"
          >
            <option value="">Todos</option>
            <option value="active">Ativo</option>
            <option value="inactive">Inativo</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2a2a] bg-[#111]">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Dono <ArrowUpDown size={12} className="text-gray-600" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400">
                  Observações
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400">
                  <button
                    type="button"
                    onClick={() => toggleSort("count")}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Joias Vinculadas <ArrowUpDown size={12} className="text-gray-600" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">
                  <button
                    type="button"
                    onClick={() => toggleSort("value")}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Valor em Estoque (USD) <ArrowUpDown size={12} className="text-gray-600" />
                  </button>
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-400">
                  Status
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-400">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                  </td>
                </tr>
              )}
              {!isLoading && paginated.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Users size={32} className="mx-auto mb-2 text-gray-700" />
                    <p className="text-sm text-gray-500">Nenhum dono encontrado</p>
                  </td>
                </tr>
              )}
              {!isLoading &&
                paginated.map((owner) => (
                  <tr
                    key={owner.id}
                    className="border-b border-[#222] hover:bg-[#1f1f1f] transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Users size={16} className="text-[#e8b82a] flex-shrink-0" />
                        <span className="font-semibold text-white">{owner.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-400 max-w-[220px] truncate" title={owner.notes ?? undefined}>
                      {owner.notes || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white tabular-nums">{owner.productsCount}</p>
                      <p className="text-[11px] text-gray-500">{owner.categorySummary}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-white tabular-nums">
                      {formatCurrency(owner.stockValueUsd)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {owner.active ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-green-500/25 bg-green-500/15 px-2.5 py-1 text-xs font-medium text-green-400">
                          <Check size={12} /> Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-400">
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/produtos?owner=${owner.id}`)}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-[#2a2a2a] hover:text-[#e8b82a] transition-colors"
                          title="Ver joias no estoque"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(owner)}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                          title="Editar"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(owner)}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a2a2a] bg-[#111] px-4 py-2.5 text-xs text-gray-500">
            <span className="tabular-nums">
              Mostrando {(safePage - 1) * pageSize + 1} a{" "}
              {Math.min(safePage * pageSize, filtered.length)} de {filtered.length}{" "}
              {filtered.length === 1 ? "dono" : "donos"}
            </span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span>Itens por página:</span>
                <select
                  aria-label="Itens por página"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded border border-[#2a2a2a] bg-[#1a1a1a] px-2 py-1 text-xs text-white focus:border-[#d4a017] focus:outline-none"
                >
                  {[25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="rounded border border-[#2a2a2a] p-1 text-gray-400 hover:bg-[#2a2a2a] hover:text-white disabled:opacity-30"
                  aria-label="Página anterior"
                >
                  <ChevronLeft size={13} />
                </button>
                <span className="flex h-6 min-w-[24px] items-center justify-center rounded bg-[#d4a017] px-2 text-xs font-semibold text-black tabular-nums">
                  {safePage}
                </span>
                <button
                  type="button"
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

      <OwnerFormDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        owner={editing}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir Dono"
        message={
          deleteTarget
            ? `Tem certeza que deseja excluir o dono "${deleteTarget.name}"? As joias vinculadas a ele ficarão sem dono definido.`
            : ""
        }
        confirmLabel="Excluir"
        loading={deleteMut.isPending}
      />
    </div>
  );
}
