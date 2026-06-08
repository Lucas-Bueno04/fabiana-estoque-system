import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useCreateSupplier, useUpdateSupplier } from "@/hooks/useSuppliers";
import type { Supplier } from "@/types/database";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().min(2, "Nome obrigatório"),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  supplier?: Supplier | null;
}

export function SupplierFormModal({ open, onClose, supplier }: Props) {
  const isEdit = !!supplier;
  const createMut = useCreateSupplier();
  const updateMut = useUpdateSupplier();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", notes: "" },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: supplier?.name ?? "",
        notes: supplier?.notes ?? "",
      });
    }
  }, [open, supplier, reset]);

  async function onSubmit(data: FormData) {
    try {
      const payload = { name: data.name, notes: data.notes || null };
      if (isEdit) {
        await updateMut.mutateAsync({ id: supplier!.id, payload });
        toast.success("Fonte atualizado.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Fonte criado.");
      }
      onClose();
    } catch {
      toast.error("Erro ao salvar fornecedor.");
    }
  }

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Editar Fonte" : "Novo Fonte"}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>Cancelar</Button>
          <Button onClick={handleSubmit(onSubmit)} loading={isPending}>
            {isEdit ? "Salvar" : "Criar"}
          </Button>
        </>
      }
    >
      <form className="space-y-3">
        <Input label="Nome *" placeholder="Nome da fonte" {...register("name")} error={errors.name?.message} />
        <Textarea label="Observação" placeholder="Informações adicionais..." {...register("notes")} />
      </form>
    </Modal>
  );
}
