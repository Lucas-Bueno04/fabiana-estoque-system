import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Package, Truck, BarChart2, ShoppingCart,
  DollarSign, Users, Settings, FileText, ChevronLeft, ChevronRight,
  Gem
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: "/",           label: "Dashboard",    icon: <LayoutDashboard size={18} /> },
  { to: "/produtos",   label: "Produtos",     icon: <Package size={18} /> },
  { to: "/fornecedores", label: "Fornecedores / Fonte", icon: <Truck size={18} /> },
  { to: "/estoque",    label: "Movimentações", icon: <BarChart2 size={18} /> },
  { to: "/vendas",     label: "Vendas",       icon: <ShoppingCart size={18} /> },
  { to: "/financeiro", label: "Financeiro",   icon: <DollarSign size={18} /> },
  { to: "/relatorios", label: "Relatórios",   icon: <FileText size={18} /> },
  { to: "/usuarios",   label: "Usuários",     icon: <Users size={18} /> },
  { to: "/configuracoes", label: "Config.",   icon: <Settings size={18} /> },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { isAdmin, profile } = useAuth();

  return (
    <aside className={cn(
      "flex flex-col bg-[#111] border-r border-[#2a2a2a] transition-all duration-300 flex-shrink-0",
      collapsed ? "w-14" : "w-56"
    )}>
      {/* Logo */}
      <div className={cn(
        "flex items-center border-b border-[#2a2a2a] px-3 py-4",
        collapsed ? "justify-center" : "gap-2 px-4"
      )}>
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#d4a017]">
          <Gem size={16} className="text-black" />
        </div>
        {!collapsed && (
          <span className="text-sm font-bold tracking-wide text-white">
            FAME <span className="text-[#d4a017]">ERP</span>
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        <ul className="space-y-0.5 px-2">
          {navItems
            .filter((item) => !item.adminOnly || isAdmin)
            .map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-[#d4a017]/15 text-[#d4a017] font-medium"
                        : "text-gray-400 hover:bg-[#1f1f1f] hover:text-white",
                      collapsed && "justify-center px-2"
                    )
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              </li>
            ))}
        </ul>
      </nav>

      {/* Meu Perfil */}
      <div className="border-t border-[#2a2a2a] px-2 py-2">
        <NavLink
          to="/perfil"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors",
              isActive
                ? "bg-[#d4a017]/15 text-[#d4a017] font-medium"
                : "text-gray-400 hover:bg-[#1f1f1f] hover:text-white",
              collapsed && "justify-center px-2"
            )
          }
          title={collapsed ? "Meu Perfil" : undefined}
        >
          <div className={cn(
            "flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#d4a017] text-[10px] font-bold text-black",
          )}>
            {profile?.full_name?.charAt(0).toUpperCase() ?? "U"}
          </div>
          {!collapsed && <span className="truncate text-xs">{profile?.full_name ?? "Meu Perfil"}</span>}
        </NavLink>
      </div>

      {/* Collapse toggle */}
      <div className="border-t border-[#2a2a2a] p-2">
        <button
          onClick={onToggle}
          className="flex w-full items-center justify-center rounded-md p-2 text-gray-500 hover:bg-[#1f1f1f] hover:text-white transition-colors"
          title={collapsed ? "Expandir" : "Recolher"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  );
}
