import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useAddStockMovement } from "@/hooks/useStock";
import { useCreateSale } from "@/hooks/useSales";
import { useProducts } from "@/hooks/useProducts";
import { useUsers } from "@/hooks/useUsers";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUsdBrlRate } from "@/services/exchangeRate";
import { settingsService } from "@/services/settingsService";
import { formatCurrency } from "@/lib/utils";
import type { StockMovementType } from "@/types/database";
import { toast } from "sonner";

const MOVEMENT_OPTIONS = [
  { value: "purchase", label: "Compra (Entrada)" },
  { value: "sale", label: "Venda (Saída)" },
  { value: "adjustment", label: "Ajuste Manual" },
  { value: "loss", label: "Perda (Saída)" },
  { value: "return", label: "Devolução (Entrada)" },
];

const simpleSchema = z.object({
  product_id: z.string().min(1, "Produto obrigatório"),
  quantity: z.coerce.number().int().min(1, "Quantidade deve ser ≥ 1"),
  notes: z.string().optional(),
});

type SimpleFormData = {
  product_id: string;
  quantity: number;
  notes?: string;
};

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

export function MovementFormModal({ open, onClose }: Props) {
  const { user } = useAuth();
  const [type, setType] = useState<StockMovementType>("purchase");
  const isSale = type === "sale";

  const { data: products = [] } = useProducts({ status: "active" });

  // ---- Branch: tipos simples (compra/ajuste/perda/devolução) ----
  const addMut = useAddStockMovement();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, reset: resetSimple, formState: { errors } } = useForm<SimpleFormData>({
    resolver: zodResolver(simpleSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: { quantity: 1 },
  });

  const isExit = ["sale", "loss"].includes(type);
  const isAdjust = type === "adjustment";

  async function onSimpleSubmit(data: SimpleFormData) {
    try {
      const qty = isExit ? -data.quantity : data.quantity;
      await addMut.mutateAsync({
        product_id: data.product_id,
        quantity: qty,
        type,
        user_id: user!.id,
        notes: data.notes || undefined,
      });
      toast.success("Movimentação registrada.");
      handleClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro desconhecido";
      toast.error(msg.includes("Estoque insuficiente") ? "Estoque insuficiente!" : "Erro ao registrar movimentação.");
    }
  }

  // ---- Branch: venda ----
  const createMut = useCreateSale();
  const { data: users = [] } = useUsers();

  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0]);
  const [sellerId, setSellerId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [clientName, setClientName] = useState("");
  const [saleNotes, setSaleNotes] = useState("");
  const [items, setItems] = useState<SaleItem[]>([{ product_id: "", quantity: 1, unit_price_usd: 0, cost_usd: 0 }]);
  const [rate, setRate] = useState<number | null>(null);
  const [rateLoading, setRateLoading] = useState(false);

  useEffect(() => {
    if (open && isSale) loadRate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isSale]);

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
  const saleProductOptions = products.map((p) => ({
    value: p.id,
    label: `${p.code} — ${p.name} (Est: ${p.stock_quantity})`,
  }));

  function resetSaleForm() {
    setSaleDate(new Date().toISOString().split("T")[0]);
    setSellerId("");
    setPartnerId("");
    setClientName("");
    setSaleNotes("");
    setItems([{ product_id: "", quantity: 1, unit_price_usd: 0, cost_usd: 0 }]);
  }

  async function onSaleSubmit() {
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
        notes: saleNotes || undefined,
        items,
      });
      toast.success("Venda registrada com sucesso!");
      handleClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(msg.includes("Estoque") ? "Estoque insuficiente em um dos produtos!" : "Erro ao registrar venda.");
    }
  }

  function handleClose() {
    resetSimple({ quantity: 1 });
    resetSaleForm();
    setType("purchase");
    onClose();
  }

  const stockProductOptions = products.map((p) => ({
    value: p.id,
    label: `${p.code} — ${p.name} (Estoque: ${p.stock_quantity})`,
  }));

  const isPending = addMut.isPending || createMut.isPending;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isSale ? "Nova Venda" : "Registrar Movimentação de Estoque"}
      size={isSale ? "xl" : "md"}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={isPending}>Cancelar</Button>
          <Button
            onClick={isSale ? onSaleSubmit : handleSubmit(onSimpleSubmit)}
            loading={isPending}
          >
            {isSale ? "Registrar Venda" : "Registrar"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="Tipo *"
          value={type}
          onChange={(e) => setType(e.target.value as StockMovementType)}
          options={MOVEMENT_OPTIONS}
        />

        {!isSale && (
          <form className="space-y-4">
            <Select
              label="Produto *"
              {...register("product_id")}
              options={stockProductOptions}
              placeholder="Selecionar produto..."
              error={errors.product_id?.message}
            />
            <Input
              label={isAdjust ? "Quantidade (positivo = entrada, negativo = saída)" : "Quantidade *"}
              type="number"
              min={isAdjust ? undefined : 1}
              {...register("quantity")}
              error={errors.quantity?.message}
              hint={isExit ? "A saída será registrada automaticamente." : undefined}
            />
            <Textarea label="Observação" {...register("notes")} />
          </form>
        )}

        {isSale && (
          <>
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
                      options={saleProductOptions}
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

            <Input label="Observações" value={saleNotes} onChange={(e) => setSaleNotes(e.target.value)} />
          </>
        )}
      </div>
    </Modal>
  );
}
