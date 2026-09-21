import { useState } from "react";
import { Plus, Search, Package, Edit, Trash2, Image, X } from "lucide-react";
import { useProducts, useDeleteProduct, useProductCategories } from "@/hooks/useProducts";
import { useSuppliers } from "@/hooks/useSuppliers";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { ProductFormModal } from "./ProductFormModal";
import type { Product } from "@/types/database";
import { toast } from "sonner";

export function ProductsView() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [costMin, setCostMin] = useState("");
  const [costMax, setCostMax] = useState("");
  const [stockMin, setStockMin] = useState("");
  const [stockMax, setStockMax] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: categories = [] } = useProductCategories();
  const { data: suppliers = [] } = useSuppliers();

  const { data: products = [], isLoading } = useProducts({
    status: statusFilter || undefined,
    search: search || undefined,
    category: categoryFilter || undefined,
    supplierId: supplierFilter || undefined,
    costMin: costMin !== "" ? Number(costMin) : undefined,
    costMax: costMax !== "" ? Number(costMax) : undefined,
    stockMin: stockMin !== "" ? Number(stockMin) : undefined,
    stockMax: stockMax !== "" ? Number(stockMax) : undefined,
  });

  const hasActiveFilters = !!(categoryFilter || supplierFilter || costMin || costMax || stockMin || stockMax);

  function clearFilters() {
    setCategoryFilter("");
    setSupplierFilter("");
    setCostMin("");
    setCostMax("");
    setStockMin("");
    setStockMax("");
  }

  const deleteMut = useDeleteProduct();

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
      toast.success("Produto excluído com sucesso.");
    } catch {
      toast.error("Erro ao excluir produto.");
    }
    setDeleteId(null);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Produtos</h1>
          <p className="text-xs text-gray-500">{products.length} produtos encontrados</p>
        </div>
        {isAdmin && (
          <Button icon={<Plus size={15} />} onClick={handleNew}>
            Novo Produto
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-64">
          <Input
            placeholder="Buscar produto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search size={14} />}
          />
        </div>
        <div className="flex gap-1">
          {["", "active", "inactive"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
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
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={categories.map((c) => ({ value: c, label: c }))}
            placeholder="Categoria"
          />
        </div>

        <div className="w-44">
          <Select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Fornecedor"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">Custo (USD)</span>
          <div className="flex items-center gap-1">
            <div className="w-24">
              <Input type="number" placeholder="Mín." value={costMin} onChange={(e) => setCostMin(e.target.value)} />
            </div>
            <span className="text-xs text-gray-600">–</span>
            <div className="w-24">
              <Input type="number" placeholder="Máx." value={costMax} onChange={(e) => setCostMax(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">Estoque</span>
          <div className="flex items-center gap-1">
            <div className="w-20">
              <Input type="number" placeholder="Mín." value={stockMin} onChange={(e) => setStockMin(e.target.value)} />
            </div>
            <span className="text-xs text-gray-600">–</span>
            <div className="w-20">
              <Input type="number" placeholder="Máx." value={stockMax} onChange={(e) => setStockMax(e.target.value)} />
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
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Produto</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Categoria</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Fornecedor</th>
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
                  <td colSpan={9} className="py-12 text-center text-sm text-gray-500">
                    <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                  </td>
                </tr>
              )}
              {!isLoading && products.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <Package size={32} className="mx-auto mb-2 text-gray-700" />
                    <p className="text-sm text-gray-500">Nenhum produto encontrado</p>
                  </td>
                </tr>
              )}
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[#222] hover:bg-[#1f1f1f] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-8 w-8 rounded-md object-cover flex-shrink-0" />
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ProductFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        product={editing}
      />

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
