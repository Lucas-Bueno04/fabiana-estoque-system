import { useState } from "react";
import { Users, Edit, ShieldCheck, ShieldAlert, UserPlus } from "lucide-react";
import { useUsers, useUpdateUser } from "@/hooks/useUsers";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { UserFormDrawer } from "./UserFormDrawer";
import { formatDateTime } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { toast } from "sonner";

export function UsersView() {
  const { data: users = [], isLoading } = useUsers();
  const updateMut = useUpdateUser();
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<"admin" | "user">("user");
  const [editActive, setEditActive] = useState(true);

  function openEdit(u: Profile) {
    setEditing(u);
    setEditName(u.full_name);
    setEditRole(u.role);
    setEditActive(u.active);
  }

  async function handleSave() {
    if (!editing) return;
    try {
      await updateMut.mutateAsync({ id: editing.id, payload: { full_name: editName, role: editRole, active: editActive } });
      toast.success("Usuário atualizado.");
      setEditing(null);
    } catch {
      toast.error("Erro ao atualizar usuário.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Usuários</h1>
          <p className="text-xs text-gray-500">{users.length} usuários cadastrados</p>
        </div>
        <Button icon={<UserPlus size={15} />} onClick={() => setNewUserOpen(true)}>
          Novo Usuário
        </Button>
      </div>

      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2a2a] bg-[#111]">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Usuário</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">E-mail</th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Perfil</th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Criado em</th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={6} className="py-12 text-center">
                  <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                </td></tr>
              )}
              {!isLoading && users.length === 0 && (
                <tr><td colSpan={6} className="py-12 text-center">
                  <Users size={32} className="mx-auto mb-2 text-gray-700" />
                  <p className="text-sm text-gray-500">Nenhum usuário encontrado</p>
                </td></tr>
              )}
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[#222] hover:bg-[#1f1f1f] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#d4a017] text-xs font-bold text-black">
                        {u.full_name.charAt(0)}
                      </div>
                      <span className="font-medium text-white">{u.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">{u.email}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {u.role === "admin" ? (
                        <ShieldCheck size={13} className="text-[#d4a017]" />
                      ) : (
                        <ShieldAlert size={13} className="text-gray-500" />
                      )}
                      <Badge variant={u.role === "admin" ? "gold" : "default"}>
                        {u.role === "admin" ? "Admin" : "Usuário"}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={u.active ? "success" : "danger"}>
                      {u.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(u.created_at)}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => openEdit(u)} className="rounded-md p-1.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors">
                      <Edit size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <UserFormDrawer open={newUserOpen} onClose={() => setNewUserOpen(false)} />

      {/* Edit modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Editar Usuário"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={updateMut.isPending}>Cancelar</Button>
            <Button onClick={handleSave} loading={updateMut.isPending}>Salvar</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Nome" value={editName} onChange={(e) => setEditName(e.target.value)} />
          <Select
            label="Perfil"
            value={editRole}
            onChange={(e) => setEditRole(e.target.value as "admin" | "user")}
            options={[
              { value: "admin", label: "Administrador" },
              { value: "user", label: "Usuário" },
            ]}
          />
          <Select
            label="Status"
            value={String(editActive)}
            onChange={(e) => setEditActive(e.target.value === "true")}
            options={[
              { value: "true", label: "Ativo" },
              { value: "false", label: "Inativo" },
            ]}
          />
        </div>
      </Modal>
    </div>
  );
}
