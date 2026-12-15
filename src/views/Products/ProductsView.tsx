import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Search,
  Package,
  Edit,
  Trash2,
  Image,
  X,
  UserCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  useProducts,
  useDeleteProduct,
  useProductCategories,
  useAssignProductOwner,
} from "@/hooks/useProducts";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useOwners } from "@/hooks/useOwners";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { ProductFormModal } from "./ProductFormModal";
import type { Product } from "@/types/database";
import { toast } from "sonner";

export function ProductsView() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState("active");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const ownerFilter = searchParams.get("owner") ?? "";
  const [costMin, setCostMin] = useState("");
  const [costMax, setCostMax] = useState("");
  const [stockMin, setStockMin] = useState("");
  const [stockMax, setStockMax] = useState("");

  function setOwnerFilter(val: string) {
    const next = new URLSearchParams(searchParams);
    if (val) next.set("owner", val);
    else next.delete("owner");
    setSearchParams(next, { replace: true });
  }

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [targetOwnerId, setTargetOwnerId] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: categories = [] } = useProductCategories();
  const { data: suppliers = [] } = useSuppliers();
  const { data: owners = [] } = useOwners();

  const { data: products = [], isLoading } = useProducts({
    status: statusFilter || undefined,
    search: deferredSearch || undefined,
    category: categoryFilter || undefined,
    supplierId: supplierFilter || undefined,
    ownerId: ownerFilter || undefined,
    costMin: costMin !== "" ? Number(costMin) : undefined,
    costMax: costMax !== "" ? Number(costMax) : undefined,
    stockMin: stockMin !== "" ? Number(stockMin) : undefined,
    stockMax: stockMax !== "" ? Number(stockMax) : undefined,
  });

  const deleteMut = useDeleteProduct();
  const assignSelectedMut = useAssignProductOwner();

  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return products.slice(start, start + pageSize);
  }, [products, safePage, pageSize]);

  const hasActiveFilters = !!(
    categoryFilter ||
    supplierFilter ||
    ownerFilter ||
    costMin ||
    costMax ||
    stockMin ||
    stockMax
  );

  function clearFilters() {
    setCategoryFilter("");
    setSupplierFilter("");
    setOwnerFilter("");
    setCostMin("");
    setCostMax("");
    setStockMin("");
    setStockMax("");
    setPage(1);
  }

  function toggleSelectAllPage() {
    if (paginated.length === 0) return;
    const allSelected = paginated.every((p) => selectedIds.has(p.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const p of paginated) next.delete(p.id);
      } else {
        for (const p of paginated) next.add(p.id);
      }
      return next;
    });
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openAssignModal() {
    setTargetOwnerId(owners[0]?.id ?? "");
    setAssignModalOpen(true);
  }

  async function handleConfirmAssign() {
    if (!targetOwnerId) {
      toast.error("Selecione um dono.");
      return;
    }

    try {
      const ids = Array.from(selectedIds);
      const count = await assignSelectedMut.mutateAsync({
        productIds: ids,
        ownerId: targetOwnerId,
      });
      setSelectedIds(new Set());
      toast.success(
        `Dono atualizado em ${count} ${count === 1 ? "joia" : "joias"}.`
      );
      setAssignModalOpen(false);
    } catch (err) {
      console.error("Erro ao atribuir dono:", err);
      const rawErr = err as { message?: string; code?: string } | null;
      const msg = err instanceof Error ? err.message : rawErr?.message ?? "";
      if (rawErr?.code === "42703" || /owner_id/i.test(msg)) {
        toast.error(
          "A coluna 'owner_id' ainda não existe em 'products'. Execute supabase/migrations/006_owners.sql no SQL Editor."
        );
      } else {
        toast.error(`Erro ao atribuir dono${msg ? `: ${msg}` : "."}`);
      }
    }
  }

  function handleEdit(p: Product) {
    setEditing(p);
    setFormOpen(true);
  }

  function handleNew() {
    setEditing(null);
    setFormOpen(true);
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
      toast.success("Produto excluído com sucesso.");
    } catch {
      toast.error("Erro ao excluir produto.");
    }
    setDeleteId(null);
  }

  const ownerFilterOptions = useMemo(
    () => [
      { value: "__none__", label: "Sem dono" },
      ...owners.map((o) => ({ value: o.id, label: o.name })),
    ],
    [owners]
  );

  const colCount = isAdmin ? 11 : 9;
  const isAssignPending = assignSelectedMut.isPending;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white leading-tight">Estoque de Joias</h1>
          <p className="text-xs text-gray-500">{products.length} produtos encontrados</p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 && (
              <>
                <Button
                  variant="outline"
                  icon={<UserCheck size={14} />}
                  onClick={openAssignModal}
                >
                  Alterar dono ({selectedIds.size})
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="rounded-md px-2.5 py-2 text-xs text-gray-400 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                >
                  Limpar seleção
                </button>
              </>
            )}
            <Button icon={<Plus size={15} />} onClick={handleNew}>
              Novo Produto
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-64">
          <Input
            placeholder="Buscar produto..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            leftIcon={<Search size={14} />}
          />
        </div>
        <div className="flex gap-1">
          {["", "active", "inactive"].map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`h-9 rounded-md px-3 text-xs transition-colors ${
                statusFilter === s
                  ? "bg-[#d4a017] text-black font-medium"
                  : "bg-[#2a2a2a] text-gray-400 hover:text-white"
              }`}
            >
              {s === "" ? "Todos" : s === "active" ? "Ativos" : "Inativos"}
            </button>
          ))}
        </div>

        <div className="w-40">
          <FilterSelect
            value={categoryFilter}
            onChange={(val) => { setCategoryFilter(val); setPage(1); }}
            options={categories.map((c) => ({ value: c, label: c }))}
            placeholder="Categoria"
          />
        </div>

        <div className="w-44">
          <FilterSelect
            value={supplierFilter}
            onChange={(val) => { setSupplierFilter(val); setPage(1); }}
            options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Fornecedor"
          />
        </div>

        <div className="w-40">
          <FilterSelect
            value={ownerFilter}
            onChange={(val) => {
              setOwnerFilter(val);
              setPage(1);
            }}
            options={ownerFilterOptions}
            placeholder="Dono"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">Custo (USD)</span>
          <div className="flex items-center gap-1">
            <div className="w-24">
              <Input
                type="number"
                placeholder="Mín."
                value={costMin}
                onChange={(e) => { setCostMin(e.target.value); setPage(1); }}
              />
            </div>
            <span className="text-xs text-gray-600">–</span>
            <div className="w-24">
              <Input
                type="number"
                placeholder="Máx."
                value={costMax}
                onChange={(e) => { setCostMax(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">Estoque</span>
          <div className="flex items-center gap-1">
            <div className="w-20">
              <Input
                type="number"
                placeholder="Mín."
                value={stockMin}
                onChange={(e) => { setStockMin(e.target.value); setPage(1); }}
              />
            </div>
            <span className="text-xs text-gray-600">–</span>
            <div className="w-20">
              <Input
                type="number"
                placeholder="Máx."
                value={stockMax}
                onChange={(e) => { setStockMax(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex h-9 items-center gap-1 rounded-md px-3 text-xs text-gray-400 hover:bg-[#2a2a2a] hover:text-white transition-colors"
          >
            <X size={13} />
            Limpar filtros
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2a2a] bg-[#111]">
                {isAdmin && (
                  <th className="w-12 px-3 py-3 text-center">
                    <div className="flex items-center justify-center">
                      <Checkbox
                        size="sm"
                        aria-label="Selecionar todos os produtos da página"
                        checked={
                          paginated.length > 0 &&
                          paginated.every((p) => selectedIds.has(p.id))
                        }
                        onChange={toggleSelectAllPage}
                      />
                    </div>
                  </th>
                )}
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Produto</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Categoria</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Fornecedor</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Dono</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Custo</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Markup</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Preço</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Estoque</th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                {isAdmin && <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={colCount} className="py-12 text-center text-sm text-gray-500">
                    <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                  </td>
                </tr>
              )}
              {!isLoading && paginated.length === 0 && (
                <tr>
                  <td colSpan={colCount} className="py-12 text-center">
                    <Package size={32} className="mx-auto mb-2 text-gray-700" />
                    <p className="text-sm text-gray-500">Nenhum produto encontrado</p>
                  </td>
                </tr>
              )}
              {paginated.map((p) => {
                const isSelected = selectedIds.has(p.id);
                const ownerName = p.owner?.name ?? null;
                return (
                  <tr
                    key={p.id}
                    className={`border-b border-[#222] hover:bg-[#1f1f1f] transition-colors ${
                      isSelected ? "bg-[#d4a017]/5" : ""
                    }`}
                  >
                    {isAdmin && (
                      <td className="px-3 py-3 text-center">
                        <div className="flex items-center justify-center">
                          <Checkbox
                            size="sm"
                            aria-label={`Selecionar ${p.name}`}
                            checked={isSelected}
                            onChange={() => toggleSelectOne(p.id)}
                          />
                        </div>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            loading="lazy"
                            className="h-8 w-8 rounded-md object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-[#2a2a2a]">
                            <Image size={14} className="text-gray-600" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-white">{p.name}</p>
                          <p className="text-xs text-gray-500">{p.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{p.category ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {(p.supplier as unknown as { name: string } | null)?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {ownerName ? (
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#d4a017]/20 text-[10px] font-bold text-[#e8b82a]">
                            {ownerName.charAt(0).toUpperCase()}
                          </span>
                          <span className="max-w-[120px] truncate text-gray-200" title={ownerName}>
                            {ownerName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-600 italic">Sem dono</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-300 text-xs">{formatCurrency(p.cost_usd)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-300 text-xs">{p.markup}×</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-[#d4a017] text-xs">{formatCurrency(p.price_usd)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`tabular-nums text-xs font-medium ${p.stock_quantity <= p.min_stock ? "text-red-400" : "text-green-400"}`}>
                        {p.stock_quantity}
                      </span>
                      <span className="text-[10px] text-gray-600"> / {p.min_stock}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={p.status === "active" ? "success" : "default"}>
                        {p.status === "active" ? "Ativo" : "Inativo"}
                      </Badge>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleEdit(p)}
                            className="rounded-md p-1.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                            title="Editar"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteId(p.id)}
                            className="rounded-md p-1.5 text-gray-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                            title="Excluir"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Rodapé de paginação (25 / 50 / 100 por página) */}
        {products.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a2a2a] bg-[#111] px-4 py-2.5 text-xs text-gray-500">
            <span className="tabular-nums">
              {(safePage - 1) * pageSize + 1} – {Math.min(safePage * pageSize, products.length)} de {products.length} produtos
            </span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span>Itens por página:</span>
                <select
                  aria-label="Itens por página"
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="rounded border border-[#2a2a2a] bg-[#1a1a1a] px-2 py-1 text-xs text-white focus:border-[#d4a017] focus:outline-none"
                >
                  {[25, 50, 100].map((n) => (
                    <option key={n} value={n}>{n}</option>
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
                <span className="px-2 text-white tabular-nums">
                  {safePage} / {totalPages}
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

      {formOpen && (
        <ProductFormModal
          open={formOpen}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          product={editing}
        />
      )}

      {/* Modal de alteração de dono em lote para itens selecionados */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={`Alterar dono (${selectedIds.size})`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssignModalOpen(false)} disabled={isAssignPending}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmAssign} loading={isAssignPending} icon={<UserCheck size={14} />}>
              Confirmar
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-gray-400">
            As {selectedIds.size} joias selecionadas terão o campo &quot;Dono&quot; atualizado para o dono escolhido abaixo.
          </p>
          <Select
            label="Dono da joia"
            value={targetOwnerId}
            onChange={(e) => setTargetOwnerId(e.target.value)}
            options={owners.map((o) => ({ value: o.id, label: o.name }))}
            placeholder="Selecione um dono..."
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir Produto"
        message="Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        loading={deleteMut.isPending}
      />
    </div>
  );
}
