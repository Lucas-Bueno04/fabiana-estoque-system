import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useAddStockMovement } from "@/hooks/useStock";
import { useProducts } from "@/hooks/useProducts";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const schema = z.object({
  product_id: z.string().min(1, "Produto obrigatório"),
  quantity: z.coerce.number().int().min(1, "Quantidade deve ser ≥ 1"),
  type: z.enum(["purchase", "sale", "adjustment", "loss", "return"]),
  notes: z.string().optional(),
});

type FormData = {
  product_id: string;
  quantity: number;
  type: "purchase" | "sale" | "adjustment" | "loss" | "return";
  notes?: string;
};

interface Props {
  open: boolean;
  onClose: () => void;
}

const MOVEMENT_OPTIONS = [
  { value: "purchase", label: "Compra (Entrada)" },
  { value: "sale", label: "Venda (Saída)" },
  { value: "adjustment", label: "Ajuste Manual" },
  { value: "loss", label: "Perda (Saída)" },
  { value: "return", label: "Devolução (Entrada)" },
];

export function StockMovementModal({ open, onClose }: Props) {
  const { user } = useAuth();
  const addMut = useAddStockMovement();
  const { data: products = [] } = useProducts({ status: "active" });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: { type: "purchase", quantity: 1 },
  });

  const movType = watch("type");
  const isExit = ["sale", "loss"].includes(movType);
  const isAdjust = movType === "adjustment";

  async function onSubmit(data: FormData) {
    try {
      const qty = isExit ? -data.quantity : data.quantity;
      await addMut.mutateAsync({
        product_id: data.product_id,
        quantity: qty,
        type: data.type,
        user_id: user!.id,
        notes: data.notes || undefined,
      });
      toast.success("Movimentação registrada.");
      reset({ type: "purchase", quantity: 1 });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro desconhecido";
      toast.error(msg.includes("Estoque insuficiente") ? "Estoque insuficiente!" : "Erro ao registrar movimentação.");
    }
  }

  const productOptions = products.map((p) => ({
    value: p.id,
    label: `${p.code} — ${p.name} (Estoque: ${p.stock_quantity})`,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar Movimentação de Estoque"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={addMut.isPending}>Cancelar</Button>
          <Button onClick={handleSubmit(onSubmit)} loading={addMut.isPending}>Registrar</Button>
        </>
      }
    >
      <form className="space-y-4">
        <Select
          label="Produto *"
          {...register("product_id")}
          options={productOptions}
          placeholder="Selecionar produto..."
          error={errors.product_id?.message}
        />
        <Select
          label="Tipo *"
          {...register("type")}
          options={MOVEMENT_OPTIONS}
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
    </Modal>
  );
}
