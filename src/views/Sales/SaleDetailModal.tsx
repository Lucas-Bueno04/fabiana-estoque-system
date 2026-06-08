import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Sale, SaleItem } from "@/types/database";

interface Props {
  sale: Sale;
  onClose: () => void;
}

export function SaleDetailModal({ sale, onClose }: Props) {
  const items: SaleItem[] = sale.items ?? [];

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={`Venda ${sale.sale_number}`}
      size="lg"
      footer={<Button variant="secondary" onClick={onClose}>Fechar</Button>}
    >
      <div className="space-y-4">
        {/* Header info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Data</span>
            <span className="text-white">{formatDate(sale.sale_date)}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Cliente</span>
            <span className="text-white">{sale.client_name ?? "—"}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Vendedor</span>
            <span className="text-white">{(sale.seller as { full_name: string } | null)?.full_name ?? "—"}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Parceiro</span>
            <span className="text-white">{(sale.partner as { full_name: string } | null)?.full_name ?? "—"}</span>
          </div>
        </div>

        {/* Items */}
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">Itens</p>
          <div className="rounded-lg border border-[#2a2a2a] overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#111]">
                <tr>
                  <th className="px-3 py-2 text-left text-gray-500">Produto</th>
                  <th className="px-3 py-2 text-right text-gray-500">Qtd</th>
                  <th className="px-3 py-2 text-right text-gray-500">Unit USD</th>
                  <th className="px-3 py-2 text-right text-gray-500">Total USD</th>
                  <th className="px-3 py-2 text-right text-gray-500">Lucro</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-t border-[#2a2a2a]">
                    <td className="px-3 py-2 text-white">{(it.product as { name: string } | null)?.name ?? "—"}</td>
                    <td className="px-3 py-2 text-right text-gray-300">{it.quantity}</td>
                    <td className="px-3 py-2 text-right text-gray-300">{formatCurrency(it.unit_price_usd)}</td>
                    <td className="px-3 py-2 text-right font-medium text-[#d4a017]">{formatCurrency(it.total_usd)}</td>
                    <td className="px-3 py-2 text-right text-green-400">{formatCurrency(it.profit_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Financial summary */}
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#111] p-4 text-sm">
          <div>
            <p className="text-xs text-gray-500">Total USD</p>
            <p className="text-lg font-bold text-[#d4a017]">{formatCurrency(sale.total_usd)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Total BRL</p>
            <p className="text-lg font-bold text-white">{formatCurrency(sale.total_brl, "BRL")}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Cotação utilizada</p>
            <p className="font-medium text-white">R$ {sale.exchange_rate.toFixed(4)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Impostos</p>
            <p className="font-medium text-white">{sale.tax_rate}%</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Lucro Parceiro ({(sale.profit_split_a * 100).toFixed(0)}%)</p>
            <p className="font-medium text-green-400">{formatCurrency(sale.partner_profit_usd)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Lucro Vendedor ({((1 - sale.profit_split_a) * 100).toFixed(0)}%)</p>
            <p className="font-medium text-green-400">{formatCurrency(sale.seller_profit_usd)}</p>
          </div>
        </div>

        {sale.notes && (
          <div>
            <p className="text-xs text-gray-500">Observações</p>
            <p className="text-sm text-gray-300">{sale.notes}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
