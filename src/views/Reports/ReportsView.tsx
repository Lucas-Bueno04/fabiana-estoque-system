import { useState } from "react";
import { FileText, Download, FileSpreadsheet } from "lucide-react";
import { useSales } from "@/hooks/useSales";
import { useStockMovements } from "@/hooks/useStock";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { toast } from "sonner";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";

type ReportType = "sales" | "financial" | "stock" | "products";

export function ReportsView() {
  const [activeReport, setActiveReport] = useState<ReportType>("sales");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data: sales = [] } = useSales({ from: from || undefined, to: to || undefined });
  const { data: movements = [] } = useStockMovements({ from: from || undefined, to: to || undefined });
  const { data: products = [] } = useProducts();

  function exportPDF() {
    const doc = new jsPDF();
    const title = REPORT_LABELS[activeReport];
    const now = new Date().toLocaleString("pt-BR");

    doc.setFontSize(18);
    doc.setTextColor(212, 160, 23);
    doc.text("Fabiana Estoque", 14, 20);

    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(title, 14, 32);

    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`Gerado em: ${now}`, 14, 40);
    if (from || to) doc.text(`Período: ${from || "início"} — ${to || "hoje"}`, 14, 46);

    let y = from || to ? 54 : 48;
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (activeReport === "sales") {
      // Headers
      doc.setFont("helvetica", "bold");
      doc.text("Nº Venda", 14, y);
      doc.text("Data", 50, y);
      doc.text("Vendedor", 80, y);
      doc.text("Total USD", 140, y);
      doc.text("Total BRL", 170, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setDrawColor(200);
      doc.line(14, y, 195, y);
      y += 4;

      sales.forEach((s) => {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(s.sale_number, 14, y);
        doc.text(formatDate(s.sale_date), 50, y);
        doc.text((s.seller as { full_name: string } | null)?.full_name?.slice(0, 18) ?? "—", 80, y);
        doc.text(formatCurrency(s.total_usd), 140, y);
        doc.text(formatCurrency(s.total_brl, "BRL"), 170, y);
        y += 6;
      });

      y += 4;
      doc.setFont("helvetica", "bold");
      doc.text(`Total: ${formatCurrency(sales.reduce((s, r) => s + r.total_usd, 0))}`, 140, y);
    }

    if (activeReport === "products") {
      doc.setFont("helvetica", "bold");
      doc.text("Código", 14, y);
      doc.text("Nome", 40, y);
      doc.text("Custo", 120, y);
      doc.text("Preço", 145, y);
      doc.text("Estoque", 170, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.line(14, y, 195, y);
      y += 4;

      products.forEach((p) => {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(p.code, 14, y);
        doc.text(p.name.slice(0, 30), 40, y);
        doc.text(formatCurrency(p.cost_usd), 120, y);
        doc.text(formatCurrency(p.price_usd), 145, y);
        doc.text(String(p.stock_quantity), 175, y);
        y += 6;
      });
    }

    doc.save(`fame-erp-${activeReport}-${Date.now()}.pdf`);
    toast.success("PDF gerado.");
  }

  function exportExcel() {
    let data: Record<string, unknown>[] = [];

    if (activeReport === "sales") {
      data = sales.map((s) => ({
        "Nº Venda": s.sale_number,
        Data: formatDate(s.sale_date),
        Vendedor: (s.seller as { full_name: string } | null)?.full_name ?? "",
        Parceiro: (s.partner as { full_name: string } | null)?.full_name ?? "",
        Cliente: s.client_name ?? "",
        "Total USD": s.total_usd,
        "Total BRL": s.total_brl,
        Cotação: s.exchange_rate,
        "Lucro Parceiro": s.partner_profit_usd,
        "Lucro Vendedor": s.seller_profit_usd,
      }));
    } else if (activeReport === "financial") {
      data = sales.map((s) => ({
        "Nº Venda": s.sale_number,
        Data: formatDate(s.sale_date),
        "Receita USD": s.total_usd,
        "Receita BRL": s.total_brl,
        "Lucro Parceiro": s.partner_profit_usd,
        "Lucro Vendedor": s.seller_profit_usd,
        "Taxa Impostos": s.tax_rate,
        "Split Parceiro": s.profit_split_a,
        Cotação: s.exchange_rate,
      }));
    } else if (activeReport === "stock") {
      data = movements.map((m) => ({
        Data: formatDateTime(m.created_at),
        Produto: (m.product as { name: string } | null)?.name ?? "",
        Código: (m.product as { code: string } | null)?.code ?? "",
        Tipo: m.type,
        Quantidade: m.quantity,
        Usuário: (m.profile as { full_name: string } | null)?.full_name ?? "",
        Observação: m.notes ?? "",
      }));
    } else if (activeReport === "products") {
      data = products.map((p) => ({
        Código: p.code,
        Nome: p.name,
        Categoria: p.category ?? "",
        "Custo USD": p.cost_usd,
        Markup: p.markup,
        "Preço USD": p.price_usd,
        "Estoque Atual": p.stock_quantity,
        "Estoque Mínimo": p.min_stock,
        Status: p.status,
      }));
    }

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Relatório");
    XLSX.writeFile(wb, `fame-erp-${activeReport}-${Date.now()}.xlsx`);
    toast.success("Excel gerado.");
  }

  const REPORT_LABELS: Record<ReportType, string> = {
    sales: "Relatório de Vendas",
    financial: "Relatório Financeiro",
    stock: "Relatório de Estoque",
    products: "Relatório de Produtos",
  };

  const recordCount = {
    sales: sales.length,
    financial: sales.length,
    stock: movements.length,
    products: products.length,
  }[activeReport];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Relatórios</h1>
          <p className="text-xs text-gray-500">{recordCount} registros</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" icon={<FileText size={14} />} onClick={exportPDF}>
            Exportar PDF
          </Button>
          <Button variant="outline" size="sm" icon={<FileSpreadsheet size={14} />} onClick={exportExcel}>
            Exportar Excel
          </Button>
        </div>
      </div>

      {/* Report type selector */}
      <div className="flex flex-wrap gap-1">
        {(Object.entries(REPORT_LABELS) as [ReportType, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveReport(key)}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
              activeReport === key ? "bg-[#d4a017] text-black" : "bg-[#2a2a2a] text-gray-400 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      {(activeReport === "sales" || activeReport === "financial" || activeReport === "stock") && (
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
          {(from || to) && (
            <button onClick={() => { setFrom(""); setTo(""); }} className="text-xs text-gray-500 hover:text-white">
              Limpar
            </button>
          )}
        </div>
      )}

      {/* Preview table */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
        <div className="border-b border-[#2a2a2a] bg-[#111] px-4 py-3 flex items-center gap-2">
          <Download size={14} className="text-[#d4a017]" />
          <span className="text-xs font-semibold text-white">{REPORT_LABELS[activeReport]}</span>
          <span className="ml-auto text-xs text-gray-500">{recordCount} registros</span>
        </div>

        <div className="overflow-x-auto">
          {activeReport === "sales" && (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#222]">
                <th className="px-4 py-2 text-left text-gray-500">Nº</th>
                <th className="px-4 py-2 text-left text-gray-500">Data</th>
                <th className="px-4 py-2 text-left text-gray-500">Vendedor</th>
                <th className="px-4 py-2 text-left text-gray-500">Parceiro</th>
                <th className="px-4 py-2 text-left text-gray-500">Cliente</th>
                <th className="px-4 py-2 text-right text-gray-500">Total USD</th>
                <th className="px-4 py-2 text-right text-gray-500">Total BRL</th>
              </tr></thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id} className="border-b border-[#1f1f1f] hover:bg-[#1f1f1f]">
                    <td className="px-4 py-2 text-[#d4a017]">{s.sale_number}</td>
                    <td className="px-4 py-2 text-gray-400">{formatDate(s.sale_date)}</td>
                    <td className="px-4 py-2 text-gray-300">{(s.seller as { full_name: string } | null)?.full_name ?? "—"}</td>
                    <td className="px-4 py-2 text-gray-300">{(s.partner as { full_name: string } | null)?.full_name ?? "—"}</td>
                    <td className="px-4 py-2 text-gray-400">{s.client_name ?? "—"}</td>
                    <td className="px-4 py-2 text-right font-medium text-white">{formatCurrency(s.total_usd)}</td>
                    <td className="px-4 py-2 text-right text-gray-300">{formatCurrency(s.total_brl, "BRL")}</td>
                  </tr>
                ))}
                {sales.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-gray-500">Nenhum dado para o período</td></tr>}
              </tbody>
            </table>
          )}

          {activeReport === "financial" && (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#222]">
                <th className="px-4 py-2 text-left text-gray-500">Nº</th>
                <th className="px-4 py-2 text-left text-gray-500">Data</th>
                <th className="px-4 py-2 text-right text-gray-500">Receita</th>
                <th className="px-4 py-2 text-right text-gray-500">L. Parceiro</th>
                <th className="px-4 py-2 text-right text-gray-500">L. Vendedor</th>
                <th className="px-4 py-2 text-right text-gray-500">Impostos</th>
              </tr></thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id} className="border-b border-[#1f1f1f] hover:bg-[#1f1f1f]">
                    <td className="px-4 py-2 text-[#d4a017]">{s.sale_number}</td>
                    <td className="px-4 py-2 text-gray-400">{formatDate(s.sale_date)}</td>
                    <td className="px-4 py-2 text-right text-white">{formatCurrency(s.total_usd)}</td>
                    <td className="px-4 py-2 text-right text-green-400">{formatCurrency(s.partner_profit_usd)}</td>
                    <td className="px-4 py-2 text-right text-blue-400">{formatCurrency(s.seller_profit_usd)}</td>
                    <td className="px-4 py-2 text-right text-gray-400">{s.tax_rate}%</td>
                  </tr>
                ))}
                {sales.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-gray-500">Nenhum dado para o período</td></tr>}
              </tbody>
            </table>
          )}

          {activeReport === "stock" && (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#222]">
                <th className="px-4 py-2 text-left text-gray-500">Data</th>
                <th className="px-4 py-2 text-left text-gray-500">Produto</th>
                <th className="px-4 py-2 text-center text-gray-500">Tipo</th>
                <th className="px-4 py-2 text-right text-gray-500">Qtd</th>
                <th className="px-4 py-2 text-left text-gray-500">Usuário</th>
              </tr></thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id} className="border-b border-[#1f1f1f] hover:bg-[#1f1f1f]">
                    <td className="px-4 py-2 text-gray-400">{formatDateTime(m.created_at)}</td>
                    <td className="px-4 py-2 text-white">{(m.product as { name: string } | null)?.name ?? "—"}</td>
                    <td className="px-4 py-2 text-center text-gray-300">{m.type}</td>
                    <td className={`px-4 py-2 text-right font-medium tabular-nums ${m.quantity > 0 ? "text-green-400" : "text-red-400"}`}>{m.quantity > 0 ? "+" : ""}{m.quantity}</td>
                    <td className="px-4 py-2 text-gray-400">{(m.profile as { full_name: string } | null)?.full_name ?? "—"}</td>
                  </tr>
                ))}
                {movements.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-gray-500">Nenhuma movimentação</td></tr>}
              </tbody>
            </table>
          )}

          {activeReport === "products" && (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#222]">
                <th className="px-4 py-2 text-left text-gray-500">Código</th>
                <th className="px-4 py-2 text-left text-gray-500">Nome</th>
                <th className="px-4 py-2 text-left text-gray-500">Categoria</th>
                <th className="px-4 py-2 text-right text-gray-500">Custo</th>
                <th className="px-4 py-2 text-right text-gray-500">Preço</th>
                <th className="px-4 py-2 text-right text-gray-500">Estoque</th>
                <th className="px-4 py-2 text-center text-gray-500">Status</th>
              </tr></thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-[#1f1f1f] hover:bg-[#1f1f1f]">
                    <td className="px-4 py-2 text-gray-400">{p.code}</td>
                    <td className="px-4 py-2 text-white">{p.name}</td>
                    <td className="px-4 py-2 text-gray-400">{p.category ?? "—"}</td>
                    <td className="px-4 py-2 text-right text-gray-300">{formatCurrency(p.cost_usd)}</td>
                    <td className="px-4 py-2 text-right text-[#d4a017]">{formatCurrency(p.price_usd)}</td>
                    <td className={`px-4 py-2 text-right font-medium ${p.stock_quantity <= p.min_stock ? "text-red-400" : "text-green-400"}`}>{p.stock_quantity}</td>
                    <td className="px-4 py-2 text-center text-gray-400">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
