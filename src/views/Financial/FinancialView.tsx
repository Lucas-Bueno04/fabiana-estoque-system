import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useSales } from "@/hooks/useSales";
import { StatCard } from "@/components/ui/Card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DollarSign, TrendingUp, Users, Percent } from "lucide-react";

const MONTHS_PT: Record<string, string> = {
  "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr",
  "05": "Mai", "06": "Jun", "07": "Jul", "08": "Ago",
  "09": "Set", "10": "Out", "11": "Nov", "12": "Dez",
};

export function FinancialView() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data: sales = [], isLoading } = useSales({ from: from || undefined, to: to || undefined });

  // Aggregate
  const totalRevenue = sales.reduce((s, r) => s + r.total_usd, 0);
  const totalPartnerProfit = sales.reduce((s, r) => s + r.partner_profit_usd, 0);
  const totalSellerProfit = sales.reduce((s, r) => s + r.seller_profit_usd, 0);
  const totalProfit = totalPartnerProfit + totalSellerProfit;
  const avgMargin = totalRevenue ? (totalProfit / totalRevenue) * 100 : 0;

  // Monthly aggregation
  const monthlyMap = new Map<string, { revenue: number; partnerProfit: number; sellerProfit: number }>();
  sales.forEach((s) => {
    const key = s.sale_date.slice(0, 7);
    const cur = monthlyMap.get(key) ?? { revenue: 0, partnerProfit: 0, sellerProfit: 0 };
    monthlyMap.set(key, {
      revenue: cur.revenue + s.total_usd,
      partnerProfit: cur.partnerProfit + s.partner_profit_usd,
      sellerProfit: cur.sellerProfit + s.seller_profit_usd,
    });
  });

  const monthlyData = Array.from(monthlyMap.entries())
    .sort()
    .map(([month, v]) => {
      const [y, m] = month.split("-");
      return { month: `${MONTHS_PT[m]}/${y.slice(2)}`, ...v };
    });

  // Seller distribution
  const sellerMap = new Map<string, { name: string; profit: number; count: number }>();
  sales.forEach((s) => {
    const sid = s.seller_id;
    const sname = (s.seller as { full_name: string } | null)?.full_name ?? sid;
    const cur = sellerMap.get(sid) ?? { name: sname, profit: 0, count: 0 };
    sellerMap.set(sid, { name: cur.name, profit: cur.profit + s.seller_profit_usd, count: cur.count + 1 });
  });

  const sellerData = Array.from(sellerMap.values()).sort((a, b) => b.profit - a.profit);
  const COLORS = ["#d4a017", "#22c55e", "#3b82f6", "#f59e0b", "#8b5cf6"];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Financeiro</h1>
          <p className="text-xs text-gray-500">Análise de receitas, custos e distribuição de lucros</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">De:</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
              className="h-8 rounded-md border border-[#2a2a2a] bg-[#111] px-2 text-xs text-white focus:border-[#d4a017] focus:outline-none" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Até:</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
              className="h-8 rounded-md border border-[#2a2a2a] bg-[#111] px-2 text-xs text-white focus:border-[#d4a017] focus:outline-none" />
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Receita Total" value={formatCurrency(totalRevenue)} icon={<DollarSign size={18} />} accent />
        <StatCard label="Lucro Total" value={formatCurrency(totalProfit)} icon={<TrendingUp size={18} />} />
        <StatCard label="Lucro Parceiro" value={formatCurrency(totalPartnerProfit)} icon={<Users size={18} />} />
        <StatCard label="Margem Média" value={`${avgMargin.toFixed(1)}%`} icon={<Percent size={18} />} />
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
              <Bar dataKey="partnerProfit" name="L. Parceiro" fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="sellerProfit" name="L. Vendedor" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Seller profit */}
      {sellerData.length > 0 && (
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">Lucro por Vendedor</p>
          <div className="space-y-2">
            {sellerData.map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-black"
                  style={{ background: COLORS[i % COLORS.length] }}>
                  {s.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-white">{s.name}</span>
                    <span className="text-xs font-medium text-[#d4a017]">{formatCurrency(s.profit)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#2a2a2a] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${totalSellerProfit ? (s.profit / totalSellerProfit) * 100 : 0}%`,
                        background: COLORS[i % COLORS.length],
                      }}
                    />
                  </div>
                </div>
                <span className="text-xs text-gray-500 w-10 text-right">{s.count} vend.</span>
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
                <th className="px-4 py-2 text-right text-gray-500">Receita</th>
                <th className="px-4 py-2 text-right text-gray-500">L. Parceiro</th>
                <th className="px-4 py-2 text-right text-gray-500">L. Vendedor</th>
                <th className="px-4 py-2 text-right text-gray-500">Impostos</th>
                <th className="px-4 py-2 text-right text-gray-500">Cotação</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={7} className="py-8 text-center text-gray-500">Carregando...</td></tr>}
              {sales.slice(0, 50).map((s) => (
                <tr key={s.id} className="border-b border-[#1f1f1f] hover:bg-[#1f1f1f]">
                  <td className="px-4 py-2 text-[#d4a017]">{s.sale_number}</td>
                  <td className="px-4 py-2 text-gray-400">{formatDate(s.sale_date)}</td>
                  <td className="px-4 py-2 text-right font-medium text-white">{formatCurrency(s.total_usd)}</td>
                  <td className="px-4 py-2 text-right text-green-400">{formatCurrency(s.partner_profit_usd)}</td>
                  <td className="px-4 py-2 text-right text-blue-400">{formatCurrency(s.seller_profit_usd)}</td>
                  <td className="px-4 py-2 text-right text-gray-500">{s.tax_rate}%</td>
                  <td className="px-4 py-2 text-right text-gray-500">R$ {s.exchange_rate.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
