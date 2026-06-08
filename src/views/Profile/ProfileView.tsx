import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, ShoppingBag, TrendingUp, DollarSign, Calendar } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdateUser } from "@/hooks/useUsers";
import { useSales } from "@/hooks/useSales";
import { supabase } from "@/lib/supabase";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

const nameSchema = z.object({
  full_name: z.string().min(2, "Nome obrigatório"),
});

const passSchema = z.object({
  new_password: z.string().min(6, "Mínimo 6 caracteres"),
  confirm_password: z.string(),
}).refine((d) => d.new_password === d.confirm_password, {
  message: "As senhas não coincidem",
  path: ["confirm_password"],
});

type NameForm = z.infer<typeof nameSchema>;
type PassForm = z.infer<typeof passSchema>;

export function ProfileView() {
  const { user, profile, refreshProfile } = useAuth();
  const updateMut = useUpdateUser();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const { data: sales = [] } = useSales({ sellerId: user?.id });

  const totalRevenue = sales.reduce((s, v) => s + v.total_usd, 0);
  const totalProfit  = sales.reduce((s, v) => s + v.partner_profit_usd + v.seller_profit_usd, 0);

  const nameForm = useForm<NameForm>({
    resolver: zodResolver(nameSchema),
    defaultValues: { full_name: profile?.full_name ?? "" },
  });

  const passForm = useForm<PassForm>({
    resolver: zodResolver(passSchema),
    defaultValues: { new_password: "", confirm_password: "" },
  });

  async function handleSaveName(data: NameForm) {
    if (!user) return;
    try {
      await updateMut.mutateAsync({ id: user.id, payload: { full_name: data.full_name } });
      await refreshProfile();
      toast.success("Nome atualizado.");
    } catch {
      toast.error("Erro ao atualizar nome.");
    }
  }

  async function handleChangePass(data: PassForm) {
    setSavingPass(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: data.new_password });
      if (error) throw error;
      passForm.reset();
      toast.success("Senha alterada com sucesso.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao alterar senha.");
    } finally {
      setSavingPass(false);
    }
  }

  const initials = profile?.full_name
    ?.split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() ?? "?";

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Hero */}
      <div className="flex items-center gap-5 rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-6">
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-[#d4a017] text-xl font-bold text-black">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-white truncate">{profile?.full_name}</h2>
          <p className="text-sm text-gray-400">{profile?.email}</p>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant={profile?.role === "admin" ? "gold" : "default"}>
              {profile?.role === "admin" ? "Administrador" : "Usuário"}
            </Badge>
            <Badge variant={profile?.active ? "success" : "danger"}>
              {profile?.active ? "Ativo" : "Inativo"}
            </Badge>
          </div>
        </div>
        <div className="hidden flex-shrink-0 text-right sm:block">
          <p className="text-[10px] text-gray-600 uppercase tracking-wider">Membro desde</p>
          <p className="text-sm text-gray-400">{profile?.created_at ? formatDate(profile.created_at) : "—"}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="flex items-center gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#d4a017]/10">
            <ShoppingBag size={16} className="text-[#d4a017]" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500">Vendas realizadas</p>
            <p className="text-xl font-bold tabular-nums text-white">{sales.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
            <DollarSign size={16} className="text-blue-400" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500">Receita gerada</p>
            <p className="text-xl font-bold tabular-nums text-white">{formatCurrency(totalRevenue)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-green-500/10">
            <TrendingUp size={16} className="text-green-400" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500">Lucro gerado</p>
            <p className="text-xl font-bold tabular-nums text-white">{formatCurrency(totalProfit)}</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">

        {/* Editar nome */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Editar Perfil</h3>
          <Input
            label="Nome completo"
            {...nameForm.register("full_name")}
            error={nameForm.formState.errors.full_name?.message}
          />
          <Input label="E-mail" value={profile?.email ?? ""} disabled />
          <Button
            className="w-full"
            onClick={nameForm.handleSubmit(handleSaveName)}
            loading={updateMut.isPending}
          >
            Salvar
          </Button>
        </div>

        {/* Alterar senha */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Alterar Senha</h3>
          <Input
            label="Nova senha"
            type={showNew ? "text" : "password"}
            placeholder="Mínimo 6 caracteres"
            {...passForm.register("new_password")}
            error={passForm.formState.errors.new_password?.message}
            rightIcon={
              <button type="button" onClick={() => setShowNew((v) => !v)} className="text-gray-500 hover:text-white transition-colors" tabIndex={-1}>
                {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            }
          />
          <Input
            label="Confirmar senha"
            type={showConfirm ? "text" : "password"}
            placeholder="Repita a nova senha"
            {...passForm.register("confirm_password")}
            error={passForm.formState.errors.confirm_password?.message}
            rightIcon={
              <button type="button" onClick={() => setShowConfirm((v) => !v)} className="text-gray-500 hover:text-white transition-colors" tabIndex={-1}>
                {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            }
          />
          <Button
            className="w-full"
            variant="secondary"
            onClick={passForm.handleSubmit(handleChangePass)}
            loading={savingPass}
          >
            Alterar Senha
          </Button>
        </div>
      </div>

      {/* Histórico de vendas */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a2a2a] px-5 py-3">
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-[#d4a017]" />
            <h3 className="text-sm font-semibold text-white">Histórico de Vendas</h3>
          </div>
          <span className="text-xs text-gray-500">{sales.length} registros</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#111]">
                <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Nº Venda</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Data</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Cliente</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Receita</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Lucro</th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center">
                    <ShoppingBag size={28} className="mx-auto mb-2 text-gray-700" />
                    <p className="text-sm text-gray-500">Nenhuma venda registrada</p>
                  </td>
                </tr>
              )}
              {sales.map((s) => (
                <tr key={s.id} className="border-t border-[#222] hover:bg-[#1f1f1f] transition-colors">
                  <td className="px-4 py-3 text-xs font-mono text-[#d4a017]">{s.sale_number}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(s.sale_date)}</td>
                  <td className="px-4 py-3 text-xs text-gray-300">{s.client_name || "—"}</td>
                  <td className="px-4 py-3 text-right text-xs font-medium tabular-nums text-white">{formatCurrency(s.total_usd)}</td>
                  <td className="px-4 py-3 text-right text-xs font-medium tabular-nums text-green-400">{formatCurrency(s.partner_profit_usd + s.seller_profit_usd)}</td>
                </tr>
              ))}
            </tbody>
            {sales.length > 0 && (
              <tfoot>
                <tr className="border-t border-[#2a2a2a] bg-[#111]">
                  <td colSpan={3} className="px-4 py-2.5 text-xs text-gray-500">Total</td>
                  <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-white">{formatCurrency(totalRevenue)}</td>
                  <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-green-400">{formatCurrency(totalProfit)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

    </div>
  );
}
