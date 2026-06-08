import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCreateUser } from "@/hooks/useUsers";
import { toast } from "sonner";

const schema = z.object({
  full_name: z.string().min(2, "Nome obrigatório"),
  email: z.string().email("E-mail inválido"),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .regex(/[A-Z]/, "Deve conter ao menos uma letra maiúscula")
    .regex(/[0-9]/, "Deve conter ao menos um número"),
  confirm_password: z.string(),
  role: z.enum(["admin", "user"]),
}).refine((d) => d.password === d.confirm_password, {
  message: "As senhas não coincidem",
  path: ["confirm_password"],
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
}

export function UserFormDrawer({ open, onClose }: Props) {
  const createMut = useCreateUser();
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: "user" },
  });

  async function onSubmit(data: FormData) {
    try {
      await createMut.mutateAsync({
        email: data.email,
        password: data.password,
        fullName: data.full_name,
        role: data.role,
      });
      toast.success("Usuário criado com sucesso.");
      reset();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao criar usuário.";
      toast.error(msg);
    }
  }

  function handleClose() {
    reset();
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title="Novo Usuário"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={createMut.isPending}>
            Cancelar
          </Button>
          <Button
            icon={<UserPlus size={15} />}
            onClick={handleSubmit(onSubmit)}
            loading={createMut.isPending}
          >
            Criar Usuário
          </Button>
        </>
      }
    >
      <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>

        {/* Dados pessoais */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Dados Pessoais</p>
          <div className="space-y-3">
            <Input
              label="Nome completo *"
              placeholder="Ex: Fabiana Silva"
              {...register("full_name")}
              error={errors.full_name?.message}
            />
            <Input
              label="E-mail *"
              type="email"
              placeholder="usuario@email.com"
              {...register("email")}
              error={errors.email?.message}
            />
          </div>
        </div>

        <div className="h-px bg-[#2a2a2a]" />

        {/* Senha */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Senha de Acesso</p>
          <div className="space-y-3">
            <Input
              label="Senha *"
              type={showPass ? "text" : "password"}
              placeholder="Mínimo 8 caracteres (maiúscula + número)"
              {...register("password")}
              error={errors.password?.message}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="text-gray-500 hover:text-white transition-colors"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              }
            />
            <Input
              label="Confirmar senha *"
              type={showConfirm ? "text" : "password"}
              placeholder="Repita a senha"
              {...register("confirm_password")}
              error={errors.confirm_password?.message}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="text-gray-500 hover:text-white transition-colors"
                  tabIndex={-1}
                >
                  {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              }
            />
          </div>
        </div>

        <div className="h-px bg-[#2a2a2a]" />

        {/* Perfil */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Permissões</p>
          <Select
            label="Perfil"
            {...register("role")}
            options={[
              { value: "user", label: "Usuário" },
              { value: "admin", label: "Administrador" },
            ]}
          />
          <p className="mt-2 text-[11px] text-gray-600">
            Administradores têm acesso completo ao sistema.
          </p>
        </div>

      </form>
    </Drawer>
  );
}
