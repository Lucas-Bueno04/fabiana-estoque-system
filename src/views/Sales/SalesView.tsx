import { useState } from "react";
import { Plus, ShoppingCart, Eye, Trash2, Search } from "lucide-react";
import { useSales, useDeleteSale } from "@/hooks/useSales";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { formatCurrency, formatDate } from "@/lib/utils";
import { SaleFormModal } from "./SaleFormModal";
import { SaleDetailModal } from "./SaleDetailModal";
import type { Sale } from "@/types/database";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export function SalesView() {
  const { isAdmin } = useAuth();
  const [formOpen, setFormOpen] = useState(false);
  const [detailSale, setDetailSale] = useState<Sale | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data: sales = [], isLoading } = useSales({ from: from || undefined, to: to || undefined });
  const deleteMut = useDeleteSale();

  const filtered = search
    ? sales.filter(
        (s) =>
          s.sale_number.toLowerCase().includes(search.toLowerCase()) ||
          s.client_name?.toLowerCase().includes(search.toLowerCase()) ||
          (s.seller as { full_name: string } | null)?.full_name?.toLowerCase().includes(search.toLowerCase())
      )
    : sales;

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMut.mutateAsync(deleteId);
      toast.success("Venda excluída.");
    } catch {
      toast.error("Erro ao excluir venda.");
    }
    setDeleteId(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Vendas</h1>
          <p className="text-xs text-gray-500">{filtered.length} registros</p>
        </div>
        <Button icon={<Plus size={15} />} onClick={() => setFormOpen(true)}>
          Nova Venda
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="w-56">
          <Input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search size={14} />} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">De:</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
            className="h-9 rounded-md border border-[#2a2a2a] bg-[#111] px-3 text-xs text-white focus:border-[#d4a017] focus:outline-none" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Até:</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
            className="h-9 rounded-md border border-[#2a2a2a] bg-[#111] px-3 text-xs text-white focus:border-[#d4a017] focus:outline-none" />
        </div>
        {(from || to) && (
          <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); }}>
            Limpar datas
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2a2a] bg-[#111]">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Nº Venda</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Data</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Vendedor</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Parceiro</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Cliente</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Total USD</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Total BRL</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Cotação</th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={9} className="py-12 text-center">
                  <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                </td></tr>
              )}
              {!isLoading && filtered.length === 0 && (
                <tr><td colSpan={9} className="py-12 text-center">
                  <ShoppingCart size={32} className="mx-auto mb-2 text-gray-700" />
                  <p className="text-sm text-gray-500">Nenhuma venda encontrada</p>
                </td></tr>
              )}
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-[#222] hover:bg-[#1f1f1f] transition-colors">
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-[#d4a017]/10 px-2 py-0.5 text-xs font-medium text-[#d4a017]">
                      {s.sale_number}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDate(s.sale_date)}</td>
                  <td className="px-4 py-3 text-xs text-gray-300">
                    {(s.seller as { full_name: string } | null)?.full_name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-300">
                    {(s.partner as { full_name: string } | null)?.full_name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">{s.client_name ?? "—"}</td>
                  <td className="px-4 py-3 text-right text-xs font-medium tabular-nums text-[#d4a017]">
                    {formatCurrency(s.total_usd)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums text-gray-300">
                    {formatCurrency(s.total_brl, "BRL")}
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums text-gray-500">
                    R$ {s.exchange_rate.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => setDetailSale(s)} className="rounded-md p-1.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors" title="Ver detalhes">
                        <Eye size={14} />
                      </button>
                      {isAdmin && (
                        <button onClick={() => setDeleteId(s.id)} className="rounded-md p-1.5 text-gray-500 hover:bg-red-500/10 hover:text-red-400 transition-colors" title="Excluir">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <SaleFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      {detailSale && <SaleDetailModal sale={detailSale} onClose={() => setDetailSale(null)} />}
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Excluir Venda" message="Tem certeza? Esta ação irá remover a venda permanentemente." confirmLabel="Excluir" loading={deleteMut.isPending} />
    </div>
  );
}
