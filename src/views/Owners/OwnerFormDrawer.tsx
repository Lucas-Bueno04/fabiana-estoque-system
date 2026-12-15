import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCreateOwner, useUpdateOwner } from "@/hooks/useOwners";
import type { Owner } from "@/types/database";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(2, "Nome do dono obrigatório"),
  notes: z.string().optional(),
  active: z.enum(["active", "inactive"]),
});

type FormData = z.infer<typeof schema>;

interface OwnerFormDrawerProps {
  open: boolean;
  onClose: () => void;
  owner?: Owner | null;
}

export function OwnerFormDrawer({ open, onClose, owner }: OwnerFormDrawerProps) {
  const isEdit = !!owner;
  const createMut = useCreateOwner();
  const updateMut = useUpdateOwner();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", notes: "", active: "active" },
  });

  useEffect(() => {
    if (open) {
      if (owner) {
        reset({
          name: owner.name,
          notes: owner.notes ?? "",
          active: owner.active ? "active" : "inactive",
        });
      } else {
        reset({ name: "", notes: "", active: "active" });
      }
    }
  }, [open, owner, reset]);

  async function onSubmit(data: FormData) {
    const payload = {
      name: data.name.trim(),
      notes: data.notes?.trim() || null,
      active: data.active === "active",
    };

    try {
      if (isEdit && owner) {
        await updateMut.mutateAsync({ id: owner.id, payload });
        toast.success("Dono atualizado com sucesso.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Dono cadastrado com sucesso.");
      }
      onClose();
    } catch (err) {
      const e = err as { code?: string; message?: string };
      if (e.code === "23505") {
        toast.error("Já existe um dono cadastrado com esse nome.");
      } else if (e.code === "42P01" || e.code === "PGRST205") {
        toast.error("Execute a migration supabase/migrations/006_owners.sql no SQL Editor do Supabase.");
      } else {
        toast.error(`Erro ao salvar dono${e.message ? `: ${e.message}` : "."}`);
      }
    }
  }

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? "Editar Dono" : "Cadastrar Dono"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            icon={<Save size={15} />}
            onClick={handleSubmit(onSubmit)}
            loading={isPending}
          >
            Salvar
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <Input
          label="Nome do Dono *"
          placeholder="Ex.: FAME"
          {...register("name")}
          error={errors.name?.message}
        />

        <Textarea
          label="Observações"
          placeholder="Informações adicionais (opcional)..."
          rows={4}
          {...register("notes")}
        />

        <Select
          label="Status *"
          {...register("active")}
          options={[
            { value: "active", label: "Ativo" },
            { value: "inactive", label: "Inativo" },
          ]}
        />
      </form>
    </Drawer>
  );
}
