import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const PAGE_TITLES: Record<string, string> = {
  "/":              "Dashboard",
  "/produtos":      "Estoque de Joias",
  "/donos":         "Donos",
  "/fornecedores":  "Fornecedores",
  "/estoque":       "Movimentações",
  "/notas-fiscais": "Notas Fiscais",
  "/financeiro":    "Financeiro",
  "/relatorios":    "Relatórios",
  "/usuarios":      "Usuários",
  "/configuracoes": "Configurações",
  "/perfil":        "Meu Perfil",
};

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] ?? "FAME Estoque";

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f0f0f]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar title={title} />
        <main className="flex-1 overflow-y-auto p-5">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
