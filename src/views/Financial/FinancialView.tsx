import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useSales } from "@/hooks/useSales";
import { StatCard } from "@/components/ui/Card";
import { DatePicker } from "@/components/ui/DatePicker";
import { aggregateFinancialDistribution } from "@/lib/profitDistribution";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DollarSign, TrendingUp, Users, Percent, Crown } from "lucide-react";

const MONTHS_PT: Record<string, string> = {
  "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr",
  "05": "Mai", "06": "Jun", "07": "Jul", "08": "Ago",
  "09": "Set", "10": "Out", "11": "Nov", "12": "Dez",
};

const COLORS = ["#d4a017", "#22c55e", "#3b82f6", "#f59e0b", "#8b5cf6"];

export function FinancialView() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data: sales = [], isLoading } = useSales({ from: from || undefined, to: to || undefined });

  const summary = useMemo(() => aggregateFinancialDistribution(sales), [sales]);

  const monthlyData = useMemo(
    () =>
      Array.from(summary.monthlyMap.entries())
        .sort()
        .map(([month, v]) => {
          const [y, m] = month.split("-");
          return { month: `${MONTHS_PT[m]}/${y.slice(2)}`, ...v };
        }),
    [summary.monthlyMap]
  );

  const totalPeopleProfit = summary.totalOwnerProfit + summary.totalSellerSplitProfit;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Financeiro</h1>
          <p className="text-xs text-gray-500">
            Análise de receitas, custos e distribuição de lucros · Joias com dono: 100% para o dono · Sem dono: dividido
          </p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">De:</span>
            <DatePicker
              aria-label="Data inicial"
              value={from}
              onChange={setFrom}
              placeholder="dd/mm/aaaa"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Até:</span>
            <DatePicker
              aria-label="Data final"
              value={to}
              onChange={setTo}
              placeholder="dd/mm/aaaa"
            />
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Receita Total"
          value={formatCurrency(summary.totalRevenue)}
          icon={<DollarSign size={18} />}
          accent
        />
        <StatCard
          label="Lucro Total"
          value={formatCurrency(summary.totalProfit)}
          sub={
            summary.totalOwnerProfit > 0
              ? `100% Dono: ${formatCurrency(summary.totalOwnerProfit)}`
              : undefined
          }
          icon={<TrendingUp size={18} />}
        />
        <StatCard
          label="Lucro Parceiro"
          value={formatCurrency(summary.totalPartnerProfit)}
          sub="Joias sem dono (dividido)"
          icon={<Users size={18} />}
        />
        <StatCard
          label="Margem Média"
          value={`${summary.avgMargin.toFixed(1)}%`}
          icon={<Percent size={18} />}
        />
      </div>

      {/* Monthly chart */}
      {monthlyData.length > 0 && (
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">Receita & Lucro por Mês</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#6b6b6b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6b6b6b", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => formatCurrency(v as number)} cursor={{ fill: "#ffffff08" }} />
              <Bar dataKey="revenue" name="Receita" fill="#d4a017" radius={[3, 3, 0, 0]} />
              <Bar dataKey="ownerProfit" name="L. Dono (100%)" fill="#e8b82a" radius={[3, 3, 0, 0]} />
              <Bar dataKey="partnerProfit" name="L. Parceiro" fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="sellerProfit" name="L. Vendedor (Div.)" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Profit distribution by owner / seller */}
      {summary.people.length > 0 && (
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Lucro por Dono / Vendedor
          </p>
          <div className="space-y-3">
            {summary.people.map((person, i) => (
              <div key={person.id} className="flex items-center gap-3">
                <div
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-black"
                  style={{ background: COLORS[i % COLORS.length] }}
                >
                  {person.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-medium text-white truncate">{person.name}</span>
                      {person.ownerProfitUsd > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a017]/35 bg-[#d4a017]/12 px-2 py-0.5 text-[10px] font-medium text-[#e8b82a]">
                          <Crown size={9} /> 100% Dono: {formatCurrency(person.ownerProfitUsd)}
                        </span>
                      )}
                      {person.splitProfitUsd > 0 && (
                        <span className="inline-flex items-center rounded-full border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[10px] text-blue-300">
                          Dividido: {formatCurrency(person.splitProfitUsd)}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#d4a017] tabular-nums">
                      {formatCurrency(person.totalProfitUsd)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#2a2a2a] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${totalPeopleProfit ? (person.totalProfitUsd / totalPeopleProfit) * 100 : 0}%`,
                        background: COLORS[i % COLORS.length],
                      }}
                    />
                  </div>
                </div>
                <span className="text-xs text-gray-500 w-12 text-right tabular-nums">
                  {person.salesCount} {person.salesCount === 1 ? "vend." : "vend."}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction list */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="border-b border-[#2a2a2a] bg-[#111] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Transações</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#222]">
                <th className="px-4 py-2 text-left text-gray-500">Nº</th>
                <th className="px-4 py-2 text-left text-gray-500">Data</th>
                <th className="px-4 py-2 text-left text-gray-500">Regra / Dono</th>
                <th className="px-4 py-2 text-right text-gray-500">Receita</th>
                <th className="px-4 py-2 text-right text-gray-500">L. Parceiro</th>
                <th className="px-4 py-2 text-right text-gray-500">L. Dono / Vend.</th>
                <th className="px-4 py-2 text-right text-gray-500">Impostos</th>
                <th className="px-4 py-2 text-right text-gray-500">Cotação</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-500">
                    Carregando...
                  </td>
                </tr>
              )}
              {!isLoading && sales.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-500">
                    Nenhuma transação encontrada no período.
                  </td>
                </tr>
              )}
              {sales.slice(0, 50).map((s) => {
                const bd = summary.breakdownBySaleId.get(s.id);
                const partnerProfit = bd ? bd.partnerProfitUsd : s.partner_profit_usd;
                const ownerOrSellerProfit = bd
                  ? bd.ownerProfitUsd + bd.sellerSplitProfitUsd
                  : s.seller_profit_usd;
                const rule = bd?.rule ?? "split";
                const ownerLabel =
                  bd && bd.ownerNames.length > 0 ? bd.ownerNames.join(", ") : "Dono";

                return (
                  <tr key={s.id} className="border-b border-[#1f1f1f] hover:bg-[#1f1f1f]">
                    <td className="px-4 py-2 text-[#d4a017] tabular-nums">{s.sale_number}</td>
                    <td className="px-4 py-2 text-gray-400 tabular-nums">{formatDate(s.sale_date)}</td>
                    <td className="px-4 py-2">
                      {rule === "owner" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a017]/35 bg-[#d4a017]/15 px-2 py-0.5 text-[10px] font-semibold text-[#e8b82a]">
                          <Crown size={9} /> 100% {ownerLabel}
                        </span>
                      ) : rule === "mixed" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/30 bg-purple-500/15 px-2 py-0.5 text-[10px] font-medium text-purple-300">
                          Misto ({ownerLabel} + Div.)
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-[#2e2e30] bg-[#222] px-2 py-0.5 text-[10px] text-gray-400">
                          Dividido ({Math.round(s.profit_split_a * 100)}/{Math.round((1 - s.profit_split_a) * 100)})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right font-medium text-white tabular-nums">
                      {formatCurrency(s.total_usd)}
                    </td>
                    <td className="px-4 py-2 text-right text-green-400 tabular-nums">
                      {formatCurrency(partnerProfit)}
                    </td>
                    <td className="px-4 py-2 text-right text-blue-400 tabular-nums">
                      {formatCurrency(ownerOrSellerProfit)}
                    </td>
                    <td className="px-4 py-2 text-right text-gray-500 tabular-nums">{s.tax_rate}%</td>
                    <td className="px-4 py-2 text-right text-gray-500 tabular-nums">
                      R$ {s.exchange_rate.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
