import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload, X, DollarSign } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useCreateProduct, useUpdateProduct, useUploadProductImage } from "@/hooks/useProducts";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useUsers } from "@/hooks/useUsers";
import { useAuth } from "@/contexts/AuthContext";
import type { Product } from "@/types/database";
import { toast } from "sonner";

const schema = z.object({
  code: z.string().min(1, "Código obrigatório"),
  name: z.string().min(2, "Nome obrigatório"),
  description: z.string().optional(),
  category: z.string().optional(),
  supplier_id: z.string().optional(),
  created_by: z.string().optional(),
  cost_usd: z.coerce.number().min(0, "Custo inválido"),
  markup: z.coerce.number().min(0.01, "Markup inválido"),
  min_stock: z.coerce.number().int().min(0),
  status: z.enum(["active", "inactive"]),
});

type FormData = {
  code: string;
  name: string;
  description?: string;
  category?: string;
  supplier_id?: string;
  created_by?: string;
  cost_usd: number;
  markup: number;
  min_stock: number;
  status: "active" | "inactive";
};

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
}

export function ProductFormModal({ open, onClose, product }: ProductFormModalProps) {
  const isEdit = !!product;
  const { user } = useAuth();
  const createMut = useCreateProduct();
  const updateMut = useUpdateProduct();
  const uploadMut = useUploadProductImage();
  const { data: suppliers = [] } = useSuppliers();
  const { data: users = [] } = useUsers();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { status: "active", markup: 2.0, min_stock: 5, cost_usd: 0 },
  });

  useEffect(() => {
    if (open) {
      if (product) {
        reset({
          code: product.code,
          name: product.name,
          description: product.description ?? "",
          category: product.category ?? "",
          supplier_id: product.supplier_id ?? "",
          created_by: product.created_by ?? "",
          cost_usd: product.cost_usd,
          markup: product.markup,
          min_stock: product.min_stock,
          status: product.status,
        });
        setImagePreview(product.image_url ?? null);
      } else {
        reset({
          status: "active",
          markup: 2.0,
          min_stock: 5,
          cost_usd: 0,
          created_by: user?.id ?? "",
        });
        setImagePreview(null);
      }
      setImageFile(null);
    }
  }, [open, product, reset, user?.id]);

  const costUsd = watch("cost_usd") ?? 0;
  const markup = watch("markup") ?? 0;
  const suggestedPrice = Number(costUsd) * Number(markup);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function onSubmit(data: FormData) {
    try {
      const imageUrl = product?.image_url ?? null;

      // Produto já salvo, mas a foto falhou: não trata como erro total
      // (evita o usuário tentar de novo e cair em "código duplicado").
      async function attachImage(productId: string, verb: string) {
        if (!imageFile) {
          toast.success(`Produto ${verb}.`);
          return;
        }
        try {
          const url = await uploadMut.mutateAsync({ file: imageFile, productId });
          await updateMut.mutateAsync({ id: productId, payload: { image_url: url } });
          toast.success(`Produto ${verb}.`);
        } catch (imgErr) {
          console.error("Erro ao enviar foto do produto:", imgErr);
          const m = (imgErr as { message?: string }).message;
          toast.warning(
            `Produto ${verb}, mas a foto não foi enviada${m ? ` (${m})` : ""}. Edite o produto para tentar de novo.`
          );
        }
      }

      if (isEdit) {
        const updated = await updateMut.mutateAsync({ id: product!.id, payload: { ...data, image_url: imageUrl ?? undefined } });
        await attachImage(updated.id, "atualizado");
      } else {
        const created = await createMut.mutateAsync({ ...data, image_url: imageUrl ?? undefined });
        await attachImage(created.id, "criado");
      }
      onClose();
    } catch (err) {
      console.error("Erro ao salvar produto:", err);
      const e = err as { code?: string; message?: string };
      if (e.code === "23505") {
        toast.error("Já existe um produto com esse código.");
      } else if (e.code === "42501") {
        toast.error("Sem permissão para salvar produtos.");
      } else {
        toast.error(`Erro ao salvar produto${e.message ? `: ${e.message}` : "."}`);
      }
    }
  }

  const isPending = createMut.isPending || updateMut.isPending || uploadMut.isPending;
  const supplierOptions = suppliers.map((s) => ({ value: s.id, label: s.name }));
  const userOptions = users.map((u) => ({ value: u.id, label: u.full_name }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? "Editar Produto" : "Cadastrar Produto"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(onSubmit)} loading={isPending}>
            {isEdit ? "Salvar Alterações" : "Cadastrar"}
          </Button>
        </>
      }
    >
      <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>

        {/* Foto */}
        <div>
          <p className="mb-2 text-xs font-medium text-gray-400">Foto do Produto</p>
          <div className="flex items-center gap-4">
            <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-xl border border-[#2a2a2a] bg-[#0f0f0f]">
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setImagePreview(null); setImageFile(null); }}
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-500 transition-colors"
                  >
                    <X size={10} />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-full w-full flex-col items-center justify-center gap-1 text-gray-600 hover:text-gray-400 transition-colors"
                >
                  <Upload size={22} />
                  <span className="text-[10px]">Adicionar</span>
                </button>
              )}
            </div>
            <div className="space-y-1">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                Escolher Foto
              </Button>
              <p className="text-[10px] text-gray-600">JPG, PNG ou WebP · Máx 5 MB</p>
            </div>
          </div>
        </div>

        <div className="h-px bg-[#2a2a2a]" />

        {/* Identificação */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Identificação</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Código *" placeholder="J001" {...register("code")} error={errors.code?.message} />
            <Input label="Nome *" placeholder="Anel de Ouro 18k" {...register("name")} error={errors.name?.message} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Input label="Categoria" placeholder="Anéis" {...register("category")} />
            <Select
              label="Fornecedor"
              {...register("supplier_id")}
              options={supplierOptions}
              placeholder="Selecionar..."
            />
          </div>
          <div className="mt-3">
            <Textarea label="Descrição" placeholder="Detalhes do produto..." {...register("description")} />
          </div>
        </div>

        <div className="h-px bg-[#2a2a2a]" />

        {/* Precificação */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Precificação</p>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Custo (USD) *"
              type="number"
              step="0.01"
              placeholder="0.00"
              leftIcon={<DollarSign size={13} />}
              {...register("cost_usd")}
              error={errors.cost_usd?.message}
            />
            <Input
              label="Markup *"
              type="number"
              step="0.01"
              placeholder="2.00"
              {...register("markup")}
              error={errors.markup?.message}
            />
          </div>
          {/* Preço sugerido calculado em tempo real */}
          <div className="mt-3 flex items-center justify-between rounded-lg border border-[#d4a017]/30 bg-[#d4a017]/5 px-4 py-3">
            <span className="text-xs text-gray-400">Preço de Venda Sugerido</span>
            <span className="text-lg font-bold tabular-nums text-[#d4a017]">
              ${suggestedPrice.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="h-px bg-[#2a2a2a]" />

        {/* Estoque e status */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Estoque & Status</p>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Estoque Mínimo"
              type="number"
              placeholder="5"
              {...register("min_stock")}
              error={errors.min_stock?.message}
            />
            <Select
              label="Status"
              {...register("status")}
              options={[
                { value: "active", label: "Ativo" },
                { value: "inactive", label: "Inativo" },
              ]}
            />
          </div>
          <div className="mt-3">
            <Select
              label="Cadastrado por"
              {...register("created_by")}
              options={userOptions}
              placeholder="Não informado"
            />
          </div>
        </div>

      </form>
    </Drawer>
  );
}
