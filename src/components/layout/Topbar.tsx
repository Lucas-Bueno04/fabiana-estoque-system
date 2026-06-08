import { Bell, LogOut, User, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface TopbarProps {
  title: string;
}

export function Topbar({ title }: TopbarProps) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="flex h-14 items-center justify-between border-b border-[#2a2a2a] bg-[#111] px-5">
      <h1 className="text-sm font-semibold text-white">{title}</h1>

      <div className="flex items-center gap-2">
        <button className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-[#2a2a2a] hover:text-white transition-colors">
          <Bell size={16} />
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-[#2a2a2a] transition-colors"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d4a017] text-xs font-bold text-black">
              {profile?.full_name?.charAt(0).toUpperCase() ?? "U"}
            </div>
            <div className="hidden flex-col items-start sm:flex">
              <span className="text-xs font-medium text-white leading-tight">
                {profile?.full_name ?? "Usuário"}
              </span>
              <span className="text-[10px] text-gray-500 capitalize">{profile?.role ?? "user"}</span>
            </div>
            <ChevronDown size={12} className="text-gray-500" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className={cn(
                "absolute right-0 top-full z-20 mt-1 w-44 rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] shadow-xl",
                "animate-fade-in"
              )}>
                <div className="border-b border-[#2a2a2a] px-3 py-2">
                  <p className="text-xs font-medium text-white">{profile?.full_name}</p>
                  <p className="text-[10px] text-gray-500">{profile?.email}</p>
                </div>
                <div className="p-1">
                  <button
                    onClick={() => { setMenuOpen(false); navigate("/perfil"); }}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-gray-400 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                  >
                    <User size={13} /> Meu Perfil
                  </button>
                  <button
                    onClick={signOut}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut size={13} /> Sair
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
