import { useState, useEffect } from "react";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCreateSale } from "@/hooks/useSales";
import { useProducts } from "@/hooks/useProducts";
import { useUsers } from "@/hooks/useUsers";
import { fetchUsdBrlRate } from "@/services/exchangeRate";
import { settingsService } from "@/services/settingsService";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface SaleItem {
  product_id: string;
  quantity: number;
  unit_price_usd: number;
  cost_usd: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SaleFormModal({ open, onClose }: Props) {
  const createMut = useCreateSale();
  const { data: products = [] } = useProducts({ status: "active" });
  const { data: users = [] } = useUsers();

  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0]);
  const [sellerId, setSellerId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [clientName, setClientName] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<SaleItem[]>([{ product_id: "", quantity: 1, unit_price_usd: 0, cost_usd: 0 }]);
  const [rate, setRate] = useState<number | null>(null);
  const [rateLoading, setRateLoading] = useState(false);

  useEffect(() => {
    if (open) loadRate();
  }, [open]);

  async function loadRate() {
    setRateLoading(true);
    let r = await fetchUsdBrlRate();
    if (!r) r = await settingsService.getAsNumber("fallback_usd_brl", 5.5);
    setRate(r);
    setRateLoading(false);
  }

  function addItem() {
    setItems((prev) => [...prev, { product_id: "", quantity: 1, unit_price_usd: 0, cost_usd: 0 }]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx: number, field: keyof SaleItem, value: string | number) {
    setItems((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };

      // Auto-fill price from product
      if (field === "product_id") {
        const p = products.find((p) => p.id === value);
        if (p) {
          next[idx].unit_price_usd = p.price_usd;
          next[idx].cost_usd = p.cost_usd;
        }
      }
      return next;
    });
  }

  const totalUsd = items.reduce((s, it) => s + it.quantity * it.unit_price_usd, 0);
  const totalBrl = totalUsd * (rate ?? 0);

  const userOptions = users.map((u) => ({ value: u.id, label: u.full_name }));
  const productOptions = products.map((p) => ({
    value: p.id,
    label: `${p.code} — ${p.name} (Est: ${p.stock_quantity})`,
  }));

  async function handleSubmit() {
    if (!sellerId || !partnerId) {
      toast.error("Informe vendedor e parceiro.");
      return;
    }
    if (items.some((it) => !it.product_id || it.quantity < 1)) {
      toast.error("Preencha todos os itens corretamente.");
      return;
    }
    try {
      await createMut.mutateAsync({
        sale_date: saleDate,
        seller_id: sellerId,
        partner_id: partnerId,
        client_name: clientName || undefined,
        notes: notes || undefined,
        items,
      });
      toast.success("Venda registrada com sucesso!");
      onClose();
      // reset
      setSaleDate(new Date().toISOString().split("T")[0]);
      setSellerId(""); setPartnerId(""); setClientName(""); setNotes("");
      setItems([{ product_id: "", quantity: 1, unit_price_usd: 0, cost_usd: 0 }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(msg.includes("Estoque") ? "Estoque insuficiente em um dos produtos!" : "Erro ao registrar venda.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nova Venda"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={createMut.isPending}>Cancelar</Button>
          <Button onClick={handleSubmit} loading={createMut.isPending}>Registrar Venda</Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Header info */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-400">Data</label>
            <input
              type="date"
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              className="h-9 rounded-md border border-[#2a2a2a] bg-[#111] px-3 text-sm text-white focus:border-[#d4a017] focus:outline-none"
            />
          </div>
          <Select label="Vendedor *" value={sellerId} onChange={(e) => setSellerId(e.target.value)} options={userOptions} placeholder="Selecionar..." />
          <Select label="Parceiro *" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} options={userOptions} placeholder="Selecionar..." />
          <Input label="Cliente" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Nome do cliente" />
        </div>

        {/* Exchange rate */}
        <div className="flex items-center gap-3 rounded-lg border border-[#d4a017]/20 bg-[#d4a017]/5 px-4 py-3">
          <div className="flex-1">
            <p className="text-xs text-gray-400">Cotação USD/BRL</p>
            <p className="text-lg font-bold text-[#d4a017]">
              {rateLoading ? "Buscando..." : rate ? `R$ ${rate.toFixed(4)}` : "—"}
            </p>
          </div>
          <Button variant="ghost" size="sm" icon={<RefreshCw size={13} />} onClick={loadRate} disabled={rateLoading}>
            Atualizar
          </Button>
        </div>

        {/* Items */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-gray-400">Itens da Venda</span>
            <Button variant="ghost" size="sm" icon={<Plus size={13} />} onClick={addItem}>
              Adicionar Item
            </Button>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_80px_100px_100px_32px] gap-2 items-end">
                <Select
                  options={productOptions}
                  placeholder="Produto..."
                  value={item.product_id}
                  onChange={(e) => updateItem(idx, "product_id", e.target.value)}
                />
                <Input
                  label={idx === 0 ? "Qtd" : ""}
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, "quantity", parseInt(e.target.value) || 1)}
                />
                <Input
                  label={idx === 0 ? "Preço USD" : ""}
                  type="number"
                  step="0.01"
                  value={item.unit_price_usd}
                  onChange={(e) => updateItem(idx, "unit_price_usd", parseFloat(e.target.value) || 0)}
                />
                <div className="flex flex-col gap-1">
                  {idx === 0 && <span className="text-xs font-medium text-gray-400">Subtotal</span>}
                  <div className="flex h-9 items-center rounded-md border border-[#2a2a2a] bg-[#111] px-2 text-xs font-medium text-[#d4a017]">
                    {formatCurrency(item.quantity * item.unit_price_usd)}
                  </div>
                </div>
                <button
                  onClick={() => removeItem(idx)}
                  disabled={items.length === 1}
                  className="mb-0 mt-auto flex h-9 w-8 items-center justify-center rounded-md text-gray-600 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="flex justify-end gap-4 rounded-lg bg-[#111] px-4 py-3 text-sm">
          <div>
            <span className="text-gray-500">Total USD: </span>
            <span className="font-bold text-[#d4a017]">{formatCurrency(totalUsd)}</span>
          </div>
          <div>
            <span className="text-gray-500">Total BRL: </span>
            <span className="font-bold text-white">{formatCurrency(totalBrl, "BRL")}</span>
          </div>
        </div>

        <Input label="Observações" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  );
}
