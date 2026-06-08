import { useState } from "react";
import { Plus, Search, Truck, Edit, Trash2 } from "lucide-react";
import { useSuppliers, useDeleteSupplier } from "@/hooks/useSuppliers";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useAuth } from "@/contexts/AuthContext";
import { SupplierFormModal } from "./SupplierFormModal";
import type { Supplier } from "@/types/database";
import { toast } from "sonner";

export function SuppliersView() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: suppliers = [], isLoading } = useSuppliers(search || undefined);
  const deleteMut = useDeleteSupplier();

  function handleEdit(s: Supplier) {
    setEditing(s);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMut.mutateAsync(deleteId);
      toast.success("Fornecedor excluído.");
    } catch {
      toast.error("Erro ao excluir. Verifique se há produtos vinculados.");
    }
    setDeleteId(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Fontes</h1>
          <p className="text-xs text-gray-500">{suppliers.length} fontes cadastradas</p>
        </div>
        {isAdmin && (
          <Button icon={<Plus size={15} />} onClick={() => { setEditing(null); setFormOpen(true); }}>
            Nova Fonte
          </Button>
        )}
      </div>

      <div className="w-64">
        <Input
          placeholder="Buscar fonte..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search size={14} />}
        />
      </div>

      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2a2a] bg-[#111]">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Nome</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Observação</th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                {isAdmin && <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={4} className="py-12 text-center">
                  <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                </td></tr>
              )}
              {!isLoading && suppliers.length === 0 && (
                <tr><td colSpan={4} className="py-12 text-center">
                  <Truck size={32} className="mx-auto mb-2 text-gray-700" />
                  <p className="text-sm text-gray-500">Nenhuma fonte cadastrada</p>
                </td></tr>
              )}
              {suppliers.map((s) => (
                <tr key={s.id} className="border-b border-[#222] hover:bg-[#1f1f1f] transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{s.name}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 max-w-xs truncate">{s.notes ?? "—"}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={s.active ? "success" : "default"}>
                      {s.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleEdit(s)} className="rounded-md p-1.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors"><Edit size={14} /></button>
                        <button onClick={() => setDeleteId(s.id)} className="rounded-md p-1.5 text-gray-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <SupplierFormModal open={formOpen} onClose={() => { setFormOpen(false); setEditing(null); }} supplier={editing} />
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Excluir Fonte" message="Tem certeza que deseja excluir esta fonte?" confirmLabel="Excluir" loading={deleteMut.isPending} />
    </div>
  );
}
