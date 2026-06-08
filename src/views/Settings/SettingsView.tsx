import { useState, useEffect } from "react";
import { Settings, Save } from "lucide-react";
import { useSettings, useUpdateSetting } from "@/hooks/useSettings";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { toast } from "sonner";

interface SettingRow {
  key: string;
  label: string;
  description: string;
  type: "number" | "text" | "percent";
  value: string;
}

const SETTING_META: Record<string, { label: string; description: string; type: "number" | "text" | "percent" }> = {
  tax_rate: { label: "Taxa de Impostos (%)", description: "Percentual de impostos estimados sobre o lucro.", type: "percent" },
  profit_split_a: { label: "Percentual do Parceiro (0-1)", description: "Fração do lucro destinada ao parceiro. Ex: 0.70 = 70%.", type: "number" },
  default_min_stock: { label: "Estoque Mínimo Padrão", description: "Quantidade padrão para novos produtos.", type: "number" },
  fallback_usd_brl: { label: "Cotação de Fallback (R$)", description: "Usado quando a API de câmbio está indisponível.", type: "number" },
  company_name: { label: "Nome da Empresa", description: "Exibido em relatórios e cabeçalhos.", type: "text" },
  default_markup: { label: "Markup Padrão", description: "Multiplicador padrão de preço para novos produtos.", type: "number" },
};

export function SettingsView() {
  const { data: settings = [], isLoading } = useSettings();
  const updateMut = useUpdateSetting();
  const [localValues, setLocalValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const map: Record<string, string> = {};
    settings.forEach((s) => { map[s.key] = s.value; });
    setLocalValues(map);
  }, [settings]);

  async function handleSave(key: string) {
    try {
      await updateMut.mutateAsync({ key, value: localValues[key] });
      toast.success("Configuração salva.");
    } catch {
      toast.error("Erro ao salvar configuração.");
    }
  }

  const rows: SettingRow[] = settings
    .filter((s) => SETTING_META[s.key])
    .map((s) => ({
      key: s.key,
      ...SETTING_META[s.key],
      value: localValues[s.key] ?? s.value,
    }));

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-white">Configurações</h1>
        <p className="text-xs text-gray-500">Parâmetros globais do sistema</p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center">
          <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card key={row.key} className="flex items-center gap-4">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#d4a017]/10">
                <Settings size={16} className="text-[#d4a017]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">{row.label}</p>
                <p className="text-xs text-gray-500">{row.description}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <input
                  type={row.type === "text" ? "text" : "number"}
                  step={row.type === "number" || row.type === "percent" ? "0.01" : undefined}
                  value={localValues[row.key] ?? ""}
                  onChange={(e) => setLocalValues((v) => ({ ...v, [row.key]: e.target.value }))}
                  className="h-8 w-28 rounded-md border border-[#2a2a2a] bg-[#111] px-2 text-sm text-white focus:border-[#d4a017] focus:outline-none text-right tabular-nums"
                />
                <Button size="sm" variant="ghost" icon={<Save size={13} />} onClick={() => handleSave(row.key)} loading={updateMut.isPending}>
                  Salvar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
