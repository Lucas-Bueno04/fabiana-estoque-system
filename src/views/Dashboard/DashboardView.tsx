import {
  DollarSign, TrendingUp, ShoppingCart, Package,
  AlertTriangle, Users, BarChart3, RefreshCw
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import { StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";
import {
  useDashboardStats, useMonthlyRevenue, useLowStockProducts,
  useTopProducts, useTopSellers
} from "@/hooks/useDashboard";
import { useQueryClient } from "@tanstack/react-query";

const CHART_COLORS = ["#d4a017", "#e8b82a", "#b8860b", "#f0c040", "#8a6010"];

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">{children}</h2>;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#3a3a3a] bg-[#1a1a1a] p-3 text-xs shadow-xl">
      <p className="mb-2 font-medium text-white">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-400">{p.name}:</span>
          <span className="text-white">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export function DashboardView() {
  const queryClient = useQueryClient();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: monthly = [] } = useMonthlyRevenue();
  const { data: lowStock = [] } = useLowStockProducts();
  const { data: topProducts = [] } = useTopProducts();
  const { data: topSellers = [] } = useTopSellers();

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  const profitData = topSellers.map((s, i) => ({
    name: s.name.split(" ")[0],
    lucro: s.profit,
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
          <p className="text-xs text-gray-500">Indicadores em tempo real · Fabiana Estoque</p>
        </div>
        <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={refresh}>
          Atualizar
        </Button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Receita Total"
          value={statsLoading ? "—" : formatCurrency(stats?.total_revenue_usd ?? 0)}
          icon={<DollarSign size={18} />}
          accent
        />
        <StatCard
          label="Receita Mensal"
          value={statsLoading ? "—" : formatCurrency(stats?.monthly_revenue_usd ?? 0)}
          icon={<TrendingUp size={18} />}
        />
        <StatCard
          label="Lucro Total"
          value={statsLoading ? "—" : formatCurrency(stats?.total_profit_usd ?? 0)}
          icon={<BarChart3 size={18} />}
        />
        <StatCard
          label="Ticket Médio"
          value={statsLoading ? "—" : formatCurrency(stats?.avg_ticket_usd ?? 0)}
          sub={`${stats?.total_sales_count ?? 0} vendas`}
          icon={<ShoppingCart size={18} />}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Receita Anual"
          value={statsLoading ? "—" : formatCurrency(stats?.annual_revenue_usd ?? 0)}
          icon={<TrendingUp size={18} />}
        />
        <StatCard
          label="Lucro Mensal"
          value={statsLoading ? "—" : formatCurrency(stats?.monthly_profit_usd ?? 0)}
          icon={<DollarSign size={18} />}
        />
        <StatCard
          label="Produtos c/ Estoque Baixo"
          value={String(lowStock.length)}
          icon={<AlertTriangle size={18} />}
        />
        <StatCard
          label="Vendedores Ativos"
          value={String(topSellers.length)}
          icon={<Users size={18} />}
        />
      </div>

      {/* Charts row 1 */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue & Profit Chart */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4 lg:col-span-2">
          <SectionTitle>Receita & Lucro Mensal (USD)</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthly} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d4a017" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#d4a017" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="month" tick={{ fill: "#6b6b6b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6b6b6b", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="revenue" name="Receita" stroke="#d4a017" fill="url(#colorRevenue)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="profit" name="Lucro" stroke="#22c55e" fill="url(#colorProfit)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <SectionTitle>Produtos Mais Vendidos</SectionTitle>
          <div className="space-y-2.5">
            {topProducts.slice(0, 6).map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#d4a017]/20 text-[10px] font-bold text-[#d4a017]">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white">{p.name}</p>
                  <p className="text-[10px] text-gray-500">{p.quantity} un · {formatCurrency(p.revenue)}</p>
                </div>
              </div>
            ))}
            {topProducts.length === 0 && (
              <p className="text-center text-xs text-gray-600 py-8">Sem dados</p>
            )}
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Seller distribution */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <SectionTitle>Lucro por Vendedor</SectionTitle>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={profitData}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={70}
                paddingAngle={3}
                dataKey="lucro"
                nameKey="name"
              >
                {profitData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => formatCurrency(v as number)} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top sellers table */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <SectionTitle>Top Vendedores</SectionTitle>
          <div className="space-y-2">
            {topSellers.map((s, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-md bg-[#111] px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#d4a017] text-[10px] font-bold text-black">
                    {s.name.charAt(0)}
                  </span>
                  <span className="truncate text-xs text-white">{s.name}</span>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-medium text-[#d4a017]">{formatCurrency(s.revenue)}</p>
                  <p className="text-[10px] text-gray-500">{s.count} vendas</p>
                </div>
              </div>
            ))}
            {topSellers.length === 0 && (
              <p className="text-center text-xs text-gray-600 py-8">Sem dados</p>
            )}
          </div>
        </div>

        {/* Low stock alert */}
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <SectionTitle>Estoque Crítico</SectionTitle>
          <div className="space-y-2">
            {lowStock.slice(0, 6).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-md bg-[#111] px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white">{p.name}</p>
                  <p className="text-[10px] text-gray-500">Mín: {p.min_stock}</p>
                </div>
                <Badge variant={p.stock_quantity === 0 ? "danger" : "warning"}>
                  {p.stock_quantity === 0 ? "Zerado" : `${p.stock_quantity} un`}
                </Badge>
              </div>
            ))}
            {lowStock.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-6">
                <Package size={24} className="text-green-500" />
                <p className="text-xs text-gray-500">Estoque OK</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Seller bar chart */}
      {topSellers.length > 0 && (
        <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-4">
          <SectionTitle>Receita por Vendedor</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topSellers.map((s, i) => ({ name: s.name.split(" ")[0], receita: s.revenue, fill: CHART_COLORS[i % CHART_COLORS.length] }))} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#6b6b6b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6b6b6b", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => formatCurrency(v as number)} cursor={{ fill: "#ffffff08" }} />
              <Bar dataKey="receita" name="Receita" radius={[4, 4, 0, 0]}>
                {topSellers.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
