import { useState } from "react";
import { Plus, BarChart2, ArrowDown, ArrowUp, AlertTriangle } from "lucide-react";
import { useStockMovements } from "@/hooks/useStock";
import { useSale } from "@/hooks/useSales";
import { useLowStockProducts } from "@/hooks/useDashboard";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDateTime } from "@/lib/utils";
import { MovementFormModal } from "./MovementFormModal";
import { SaleDetailModal } from "./SaleDetailModal";
import type { StockMovementType } from "@/types/database";

const TYPE_LABELS: Record<StockMovementType, string> = {
  purchase: "Compra",
  sale: "Venda",
  adjustment: "Ajuste",
  loss: "Perda",
  return: "Devolução",
};

const TYPE_BADGE: Record<StockMovementType, "success" | "danger" | "warning" | "info" | "default"> = {
  purchase: "success",
  sale: "danger",
  adjustment: "info",
  loss: "warning",
  return: "default",
};

export function StockView() {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"movements" | "alerts">("movements");
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const { data: movements = [], isLoading } = useStockMovements({ limit: 100 });
  const { data: lowStock = [] } = useLowStockProducts();
  const { data: selectedSale } = useSale(selectedSaleId ?? "");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Controle de Estoque</h1>
          <p className="text-xs text-gray-500">{movements.length} movimentações · {lowStock.length} alertas</p>
        </div>
        <Button icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
          Registrar Movimentação
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1">
        {(["movements", "alerts"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab ? "bg-[#d4a017] text-black" : "bg-[#2a2a2a] text-gray-400 hover:text-white"
            }`}
          >
            {tab === "movements" ? "Movimentações" : `Alertas (${lowStock.length})`}
          </button>
        ))}
      </div>

      {activeTab === "movements" && (
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2a2a2a] bg-[#111]">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Data</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Produto</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Tipo</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Quantidade</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Usuário</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Observação</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr><td colSpan={6} className="py-12 text-center">
                    <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                  </td></tr>
                )}
                {!isLoading && movements.length === 0 && (
                  <tr><td colSpan={6} className="py-12 text-center">
                    <BarChart2 size={32} className="mx-auto mb-2 text-gray-700" />
                    <p className="text-sm text-gray-500">Nenhuma movimentação registrada</p>
                  </td></tr>
                )}
                {movements.map((m) => {
                  const isEntry = ["purchase", "return"].includes(m.type) || (m.type === "adjustment" && m.quantity > 0);
                  const isSaleRow = m.type === "sale" && !!m.sale_id;
                  return (
                    <tr
                      key={m.id}
                      onClick={isSaleRow ? () => setSelectedSaleId(m.sale_id) : undefined}
                      title={isSaleRow ? "Ver detalhes da venda" : undefined}
                      className={`border-b border-[#222] hover:bg-[#1f1f1f] transition-colors ${isSaleRow ? "cursor-pointer" : ""}`}
                    >
                      <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(m.created_at)}</td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-white">{(m.product as { name: string } | null)?.name ?? "—"}</p>
                        <p className="text-xs text-gray-500">{(m.product as { code: string } | null)?.code}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant={TYPE_BADGE[m.type]}>{TYPE_LABELS[m.type]}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`flex items-center justify-end gap-1 text-sm font-medium tabular-nums ${isEntry ? "text-green-400" : "text-red-400"}`}>
                          {isEntry ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
                          {Math.abs(m.quantity)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {(m.profile as { full_name: string } | null)?.full_name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{m.notes ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "alerts" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lowStock.length === 0 ? (
            <Card className="col-span-full text-center py-8">
              <p className="text-sm text-gray-500">Nenhum alerta de estoque</p>
            </Card>
          ) : (
            lowStock.map((p) => (
              <Card key={p.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">{p.name}</p>
                  <p className="text-xs text-gray-500">Código: {p.code}</p>
                  <p className="text-xs text-gray-500">Mínimo: {p.min_stock}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1">
                    <AlertTriangle size={14} className={p.stock_quantity === 0 ? "text-red-400" : "text-yellow-400"} />
                    <span className={`text-xl font-bold tabular-nums ${p.stock_quantity === 0 ? "text-red-400" : "text-yellow-400"}`}>
                      {p.stock_quantity}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">em estoque</p>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      <MovementFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
      {selectedSale && <SaleDetailModal sale={selectedSale} onClose={() => setSelectedSaleId(null)} />}
    </div>
  );
}
