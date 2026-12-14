import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  Copy,
  FileText,
  FileCode2,
  Image as ImageIcon,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Eye,
  List,
  Clock,
  User,
  Store,
  Package,
  Calculator,
  Paperclip,
  Info,
  Calendar,
  Link2,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import { invoicesService, type InvoiceFileKind } from "@/services/invoicesService";
import { parseNfeXmlDetails } from "@/lib/nfeXmlParser";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice } from "@/types/database";
import { toast } from "sonner";

type PreviewTab = "document" | "details" | "history";

interface Props {
  invoice: Invoice | null;
  onClose: () => void;
  invoices?: Invoice[];
  onSelectInvoice?: (invoice: Invoice) => void;
}

function formatAccessKeyGroups(key?: string | null): string {
  if (!key) return "—";
  const digits = key.replace(/\s+/g, "");
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return formatDate(iso);
  }
}

export function InvoicePreviewModal({ invoice, onClose, invoices = [], onSelectInvoice }: Props) {
  const [activeTab, setActiveTab] = useState<PreviewTab>("document");
  const [selectedFileKind, setSelectedFileKind] = useState<InvoiceFileKind | null>(null);
  const [zoom, setZoom] = useState(100);

  // Travar scroll e fechar no ESC
  useEffect(() => {
    if (!invoice) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [invoice, onClose]);

  const availableFiles: Array<{
    kind: InvoiceFileKind;
    path: string;
    name: string;
    label: string;
  }> = invoice
    ? ([
        invoice.pdf_path
          ? { kind: "pdf" as const, path: invoice.pdf_path, name: invoice.pdf_name ?? `NF-${invoice.invoice_number}.pdf`, label: "PDF" }
          : null,
        invoice.image_path
          ? { kind: "image" as const, path: invoice.image_path, name: invoice.image_name ?? `NF-${invoice.invoice_number}.png`, label: "Imagem" }
          : null,
        invoice.xml_path
          ? { kind: "xml" as const, path: invoice.xml_path, name: invoice.xml_name ?? `NF-${invoice.invoice_number}.xml`, label: "XML" }
          : null,
      ].filter((item): item is NonNullable<typeof item> => item !== null))
    : [];

  const currentFile =
    (selectedFileKind ? availableFiles.find((f) => f.kind === selectedFileKind) : null) ??
    availableFiles[0] ??
    null;

  // Signed URL do arquivo atual para visualização
  const { data: signedUrl = null, isLoading: loadingUrl } = useQuery({
    queryKey: ["invoice-signed-url", currentFile?.path],
    queryFn: () => invoicesService.getSignedUrl(currentFile!.path),
    enabled: !!invoice && !!currentFile?.path,
    staleTime: 30 * 60_000,
  });

  // Se houver XML vinculado, busca e interpreta detalhes (emitente, produtos, impostos)
  const { data: xmlPayload = null } = useQuery({
    queryKey: ["invoice-xml-details", invoice?.xml_path],
    queryFn: async () => {
      const url = await invoicesService.getSignedUrl(invoice!.xml_path!);
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const text = await resp.text();
      return { raw: text, details: parseNfeXmlDetails(text) };
    },
    enabled: !!invoice?.xml_path,
    staleTime: 30 * 60_000,
  });

  if (!invoice) return null;

  const currentIndex = invoices.findIndex((item) => item.id === invoice.id);
  const prevInvoice = currentIndex > 0 ? invoices[currentIndex - 1] : null;
  const nextInvoice = currentIndex >= 0 && currentIndex < invoices.length - 1 ? invoices[currentIndex + 1] : null;

  const xmlDetails = xmlPayload?.details ?? null;
  const isEntry = (invoice.type ?? "exit") === "entry";
  const pdfFile = availableFiles.find((f) => f.kind === "pdf");
  const xmlFile = availableFiles.find((f) => f.kind === "xml");
  const imgFile = availableFiles.find((f) => f.kind === "image");

  async function handleDownload(path: string, name: string) {
    try {
      await invoicesService.downloadFile(path, name);
    } catch {
      toast.error("Erro ao baixar arquivo.");
    }
  }

  function handleCopyKey() {
    if (!invoice?.access_key) return;
    navigator.clipboard.writeText(invoice.access_key);
    toast.success("Chave de acesso copiada.");
  }

  const renderDetailsCards = (fullWidth = false) => (
    <div className={fullWidth ? "grid grid-cols-1 gap-3.5 md:grid-cols-2" : "space-y-3"}>
      {/* Dados fiscais */}
      <div className={`rounded-xl border border-[#262626] bg-[#18181a] p-3.5 ${fullWidth ? "md:col-span-2" : ""}`}>
        <div className="mb-3 flex items-center gap-2">
          <FileText size={14} className="text-[#e8b82a]" />
          <h3 className="text-xs font-semibold text-white">Dados fiscais</h3>
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-[11px] text-gray-500">Número da NF-e</p>
            <p className="mt-0.5 font-semibold text-white tabular-nums">{invoice.invoice_number}</p>
          </div>
          <div>
            <p className="text-[11px] text-gray-500">Série</p>
            <p className="mt-0.5 font-semibold text-white tabular-nums">{invoice.series ?? "—"}</p>
          </div>
          <div>
            <p className="text-[11px] text-gray-500">Data de Emissão</p>
            <p className="mt-0.5 font-semibold text-white tabular-nums">{formatDate(invoice.issue_date)}</p>
          </div>
        </div>
        {invoice.access_key && (
          <div className="mt-3 border-t border-[#242426] pt-2.5">
            <p className="text-[11px] text-gray-500">Chave de Acesso</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="break-all text-[11px] font-medium tracking-wide text-gray-200">
                {formatAccessKeyGroups(invoice.access_key)}
              </code>
              <button
                type="button"
                onClick={handleCopyKey}
                className="flex-shrink-0 rounded-md p-1.5 text-gray-400 transition-colors hover:bg-[#262626] hover:text-[#e8b82a]"
                title="Copiar chave de acesso"
              >
                <Copy size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cliente + Emitente / Venda */}
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${fullWidth ? "md:col-span-2" : ""}`}>
        <div className="rounded-xl border border-[#262626] bg-[#18181a] p-3.5">
          <div className="mb-2 flex items-center gap-2">
            <User size={14} className="text-[#e8b82a]" />
            <h3 className="text-xs font-semibold text-white">
              {isEntry ? "Fornecedor" : "Cliente"}
            </h3>
          </div>
          <p className="text-xs font-medium text-white truncate" title={invoice.client_name ?? undefined}>
            {invoice.client_name ?? xmlDetails?.recipient?.name ?? "—"}
          </p>
          {xmlDetails?.recipient?.document && (
            <div className="mt-2">
              <p className="text-[10px] text-gray-500">CPF/CNPJ</p>
              <p className="text-xs text-gray-300 tabular-nums">{xmlDetails.recipient.document}</p>
            </div>
          )}
        </div>

        {xmlDetails?.issuer?.name ? (
          <div className="rounded-xl border border-[#262626] bg-[#18181a] p-3.5">
            <div className="mb-2 flex items-center gap-2">
              <Store size={14} className="text-[#e8b82a]" />
              <h3 className="text-xs font-semibold text-white">Emitente</h3>
            </div>
            <p className="text-xs font-medium text-white truncate" title={xmlDetails.issuer.name}>
              {xmlDetails.issuer.name}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {xmlDetails.issuer.cnpj && (
                <div>
                  <p className="text-[10px] text-gray-500">CNPJ</p>
                  <p className="text-xs text-gray-300 tabular-nums">{xmlDetails.issuer.cnpj}</p>
                </div>
              )}
              {xmlDetails.issuer.ie && (
                <div>
                  <p className="text-[10px] text-gray-500">IE</p>
                  <p className="text-xs text-gray-300 tabular-nums">{xmlDetails.issuer.ie}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#262626] bg-[#18181a] p-3.5">
            <div className="mb-2 flex items-center gap-2">
              <Link2 size={14} className="text-[#e8b82a]" />
              <h3 className="text-xs font-semibold text-white">Venda Vinculada</h3>
            </div>
            <p className="text-xs font-medium text-white">
              {invoice.sale?.sale_number ?? "Nota avulsa"}
            </p>
            {invoice.sale?.client_name && (
              <p className="mt-1 text-[11px] text-gray-400 truncate">{invoice.sale.client_name}</p>
            )}
          </div>
        )}
      </div>

      {/* Produtos vinculados no estoque */}
      {invoice.linked_products && invoice.linked_products.length > 0 && (
        <div className={`rounded-xl border border-[#262626] bg-[#18181a] p-3.5 ${fullWidth ? "md:col-span-2" : ""}`}>
          <div className="mb-2.5 flex items-center gap-2">
            <Link2 size={14} className="text-[#e8b82a]" />
            <h3 className="text-xs font-semibold text-white">
              Produtos vinculados{" "}
              <span className="font-normal text-gray-500">
                ({invoice.linked_products.length} {invoice.linked_products.length === 1 ? "produto" : "produtos"})
              </span>
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {invoice.linked_products.map((lp) => (
              <div
                key={lp.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#262628] bg-[#141416] px-2.5 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-white" title={lp.product?.name}>
                    {lp.product?.name ?? "Produto"}
                  </p>
                  {lp.product?.code && (
                    <p className="text-[10px] text-gray-500 tabular-nums">
                      {lp.product.code}
                      {lp.product.category ? ` · ${lp.product.category}` : ""}
                    </p>
                  )}
                </div>
                <span className="flex-shrink-0 rounded bg-[#d4a017]/15 px-2 py-0.5 text-[10px] font-semibold text-[#e8b82a] tabular-nums">
                  {lp.quantity} un
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Produtos (quando extraídos do XML) */}
      {xmlDetails && xmlDetails.products.length > 0 && (
        <div className={`rounded-xl border border-[#262626] bg-[#18181a] p-3.5 ${fullWidth ? "md:col-span-2" : ""}`}>
          <div className="mb-2.5 flex items-center gap-2">
            <Package size={14} className="text-[#e8b82a]" />
            <h3 className="text-xs font-semibold text-white">
              Produtos{" "}
              <span className="font-normal text-gray-500">
                ({xmlDetails.products.length} {xmlDetails.products.length === 1 ? "item" : "itens"})
              </span>
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-[#262626] text-gray-500">
                  <th className="pb-1.5 text-left font-medium">Descrição</th>
                  <th className="pb-1.5 text-left font-medium">Código</th>
                  <th className="pb-1.5 text-right font-medium">Quant.</th>
                  <th className="pb-1.5 text-right font-medium">Valor Unit.</th>
                  <th className="pb-1.5 text-right font-medium">Valor Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222]">
                {xmlDetails.products.map((prod, idx) => (
                  <tr key={`${prod.code}-${idx}`} className="text-gray-200">
                    <td className="py-1.5 pr-2 max-w-[180px] truncate" title={prod.description}>
                      {prod.description}
                    </td>
                    <td className="py-1.5 pr-2 text-gray-400 tabular-nums">{prod.code}</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums">{prod.quantity}</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums">
                      {formatCurrency(prod.unitPrice, invoice.currency)}
                    </td>
                    <td className="py-1.5 text-right font-medium text-white tabular-nums">
                      {formatCurrency(prod.totalPrice, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Totais e impostos + Arquivos vinculados & Anexação */}
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${fullWidth ? "md:col-span-2" : ""}`}>
        {/* Totais e impostos */}
        <div className="flex flex-col justify-between rounded-xl border border-[#262626] bg-[#18181a] p-3.5">
          <div>
            <div className="mb-2.5 flex items-center gap-2">
              <Calculator size={14} className="text-[#e8b82a]" />
              <h3 className="text-xs font-semibold text-white">Totais e impostos</h3>
            </div>
            <div className="space-y-1.5 text-xs">
              {xmlDetails?.totals?.productsValue !== undefined && (
                <div className="flex items-center justify-between text-gray-400">
                  <span>Valor dos Produtos</span>
                  <span className="text-gray-200 tabular-nums">
                    {formatCurrency(xmlDetails.totals.productsValue, invoice.currency)}
                  </span>
                </div>
              )}
              {xmlDetails?.totals?.discount !== undefined && (
                <div className="flex items-center justify-between text-gray-400">
                  <span>Descontos</span>
                  <span className="text-gray-200 tabular-nums">
                    {formatCurrency(xmlDetails.totals.discount, invoice.currency)}
                  </span>
                </div>
              )}
              {xmlDetails?.totals?.icmsBase !== undefined && (
                <div className="flex items-center justify-between text-gray-400">
                  <span>Base de Cálculo ICMS</span>
                  <span className="text-gray-200 tabular-nums">
                    {formatCurrency(xmlDetails.totals.icmsBase, invoice.currency)}
                  </span>
                </div>
              )}
              {xmlDetails?.totals?.icmsValue !== undefined && (
                <div className="flex items-center justify-between text-gray-400">
                  <span>Valor do ICMS</span>
                  <span className="text-gray-200 tabular-nums">
                    {formatCurrency(xmlDetails.totals.icmsValue, invoice.currency)}
                  </span>
                </div>
              )}
              {!xmlDetails?.totals && (
                <div className="flex items-center justify-between text-gray-400">
                  <span>Moeda</span>
                  <span className="text-gray-200">{invoice.currency}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-lg border border-[#d4a017]/50 bg-[#d4a017]/10 px-3 py-2">
            <span className="text-xs font-semibold text-[#f5d061]">Valor Total da Nota</span>
            <span className="text-sm font-bold text-[#f5d061] tabular-nums">
              {formatCurrency(invoice.amount, invoice.currency)}
            </span>
          </div>
        </div>

        {/* Coluna Arquivos vinculados + Informações de anexação */}
        <div className="space-y-3">
          <div className="rounded-xl border border-[#262626] bg-[#18181a] p-3.5">
            <div className="mb-2.5 flex items-center gap-2">
              <Paperclip size={14} className="text-[#e8b82a]" />
              <h3 className="text-xs font-semibold text-white">Arquivos vinculados</h3>
            </div>
            {availableFiles.length === 0 ? (
              <p className="text-xs text-gray-500">Nenhum arquivo anexado.</p>
            ) : (
              <div className="space-y-2">
                {availableFiles.map((file) => {
                  const isCurrent = currentFile?.kind === file.kind;
                  return (
                    <div
                      key={file.kind}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                        isCurrent
                          ? "border-[#d4a017]/40 bg-[#d4a017]/5"
                          : "border-[#262626] bg-[#141416]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex h-6 w-7 flex-shrink-0 items-center justify-center rounded text-[9px] font-bold ${
                            file.kind === "pdf"
                              ? "bg-red-500/20 text-red-400"
                              : file.kind === "xml"
                                ? "bg-[#d4a017]/20 text-[#e8b82a]"
                                : "bg-sky-500/20 text-sky-400"
                          }`}
                        >
                          {file.kind === "image" ? "IMG" : file.kind.toUpperCase()}
                        </span>
                        <span className="truncate text-[11px] font-medium text-white" title={file.name}>
                          {file.name}
                        </span>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDownload(file.path, file.name)}
                          className="rounded p-1 text-gray-400 transition-colors hover:bg-[#262626] hover:text-white"
                          title={`Baixar ${file.label}`}
                        >
                          <Download size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFileKind(file.kind);
                            setActiveTab("document");
                          }}
                          className={`rounded p-1 transition-colors hover:bg-[#262626] ${
                            isCurrent ? "text-[#e8b82a]" : "text-gray-400 hover:text-white"
                          }`}
                          title={`Visualizar ${file.label}`}
                        >
                          <Eye size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#262626] bg-[#18181a] p-3.5">
            <div className="mb-2 flex items-center gap-2">
              <Info size={14} className="text-[#e8b82a]" />
              <h3 className="text-xs font-semibold text-white">Informações de anexação</h3>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Calendar size={12} className="text-gray-500" />
                  Data da anexação
                </span>
                <span className="text-gray-200 tabular-nums">{formatDateTime(invoice.created_at)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <User size={12} className="text-gray-500" />
                  Usuário responsável
                </span>
                <span className="truncate text-gray-200">{invoice.profile?.full_name ?? "—"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Observações (quando houver) */}
      {invoice.notes && (
        <div className={`rounded-xl border border-[#262626] bg-[#18181a] p-3.5 text-xs ${fullWidth ? "md:col-span-2" : ""}`}>
          <p className="mb-1 text-[11px] font-medium text-gray-500">Observações</p>
          <p className="whitespace-pre-wrap text-gray-300">{invoice.notes}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`NF-e ${invoice.invoice_number}`}
        className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#2a2a2c] bg-[#141416] shadow-2xl animate-fade-in"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242426] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-[#2e2e30] bg-[#1c1c1e] text-gray-300">
              <FileText size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white leading-tight">
                  NF-e {invoice.invoice_number}
                </h2>
                {isEntry ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                    <ArrowDown size={10} /> Entrada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#d4a017]/30 bg-[#d4a017]/15 px-2 py-0.5 text-[10px] font-semibold text-[#e8b82a]">
                    <ArrowUp size={10} /> Saída
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                {isEntry
                  ? "Consulta documental da nota fiscal de entrada (compra)"
                  : "Consulta documental da nota fiscal de saída (venda)"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Navegação Anterior / Próxima */}
            {invoices.length > 1 && onSelectInvoice && (
              <div className="flex items-center gap-1.5 pr-1 border-r border-[#262628]">
                <button
                  type="button"
                  disabled={!prevInvoice}
                  onClick={() => {
                    if (!prevInvoice) return;
                    setSelectedFileKind(null);
                    setZoom(100);
                    onSelectInvoice(prevInvoice);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2c2c2e] bg-[#1b1b1d] px-2.5 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:border-[#3e3e42] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={!nextInvoice}
                  onClick={() => {
                    if (!nextInvoice) return;
                    setSelectedFileKind(null);
                    setZoom(100);
                    onSelectInvoice(nextInvoice);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2c2c2e] bg-[#1b1b1d] px-2.5 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:border-[#3e3e42] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Próxima
                  <ChevronRight size={14} />
                </button>
              </div>
            )}

            {/* Botões de download rápido */}
            {pdfFile && (
              <button
                type="button"
                onClick={() => handleDownload(pdfFile.path, pdfFile.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a017]/55 bg-[#1b1913] px-3 py-1.5 text-xs font-medium text-[#f5d061] transition-colors hover:border-[#e8b82a] hover:bg-[#d4a017]/15"
              >
                <Download size={13} />
                Baixar PDF
              </button>
            )}
            {xmlFile && (
              <button
                type="button"
                onClick={() => handleDownload(xmlFile.path, xmlFile.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a017]/55 bg-[#1b1913] px-3 py-1.5 text-xs font-medium text-[#f5d061] transition-colors hover:border-[#e8b82a] hover:bg-[#d4a017]/15"
              >
                <Download size={13} />
                Baixar XML
              </button>
            )}
            {imgFile && !pdfFile && (
              <button
                type="button"
                onClick={() => handleDownload(imgFile.path, imgFile.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a017]/55 bg-[#1b1913] px-3 py-1.5 text-xs font-medium text-[#f5d061] transition-colors hover:border-[#e8b82a] hover:bg-[#d4a017]/15"
              >
                <Download size={13} />
                Baixar Imagem
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualização"
              className="ml-1 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-[#242426] hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Abas */}
        <div className="flex items-center gap-2 px-5 pt-3.5 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab("document")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "document"
                ? "bg-[#e8b82a] text-black shadow-sm"
                : "border border-[#2a2a2c] bg-[#1a1a1c] text-gray-400 hover:text-white"
            }`}
          >
            <FileText size={14} />
            Visualizar Documento
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "details"
                ? "bg-[#e8b82a] text-black shadow-sm"
                : "border border-[#2a2a2c] bg-[#1a1a1c] text-gray-400 hover:text-white"
            }`}
          >
            <List size={14} />
            Detalhes da Nota
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "history"
                ? "bg-[#e8b82a] text-black shadow-sm"
                : "border border-[#2a2a2c] bg-[#1a1a1c] text-gray-400 hover:text-white"
            }`}
          >
            <Clock size={14} />
            Histórico
          </button>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {activeTab === "document" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Visualizador à esquerda */}
              <div className="flex flex-col overflow-hidden rounded-xl border border-[#262628] bg-[#18181a] lg:col-span-6">
                {/* Toolbar do visualizador */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242426] bg-[#1c1c1f] px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    {currentFile?.kind === "pdf" && <FileText size={14} className="text-red-400 flex-shrink-0" />}
                    {currentFile?.kind === "xml" && <FileCode2 size={14} className="text-[#e8b82a] flex-shrink-0" />}
                    {currentFile?.kind === "image" && <ImageIcon size={14} className="text-sky-400 flex-shrink-0" />}
                    <span className="truncate font-medium text-gray-200">
                      {currentFile?.name ?? "Sem arquivo"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-gray-400">
                    {currentFile?.kind === "image" && (
                      <div className="flex items-center gap-1 border-r border-[#2c2c2e] pr-2">
                        <button
                          type="button"
                          onClick={() => setZoom((z) => Math.max(50, z - 25))}
                          className="rounded p-1 hover:bg-[#2a2a2c] hover:text-white"
                          title="Diminuir zoom"
                        >
                          <ZoomOut size={13} />
                        </button>
                        <span className="w-10 text-center text-[11px] font-medium text-gray-300 tabular-nums">
                          {zoom}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setZoom((z) => Math.min(200, z + 25))}
                          className="rounded p-1 hover:bg-[#2a2a2c] hover:text-white"
                          title="Aumentar zoom"
                        >
                          <ZoomIn size={13} />
                        </button>
                      </div>
                    )}

                    {signedUrl && (
                      <a
                        href={signedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded p-1 hover:bg-[#2a2a2c] hover:text-white"
                        title="Abrir em nova aba"
                      >
                        <Maximize2 size={13} />
                      </a>
                    )}
                    {currentFile && (
                      <button
                        type="button"
                        onClick={() => handleDownload(currentFile.path, currentFile.name)}
                        className="rounded p-1 hover:bg-[#2a2a2c] hover:text-white"
                        title="Baixar arquivo"
                      >
                        <Download size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Área do documento */}
                <div className="relative flex min-h-[480px] flex-1 items-center justify-center bg-[#0e0e10]">
                  {!currentFile ? (
                    <div className="p-8 text-center text-xs text-gray-500">
                      Nenhum arquivo anexado a esta nota.
                    </div>
                  ) : loadingUrl ? (
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#d4a017] border-t-transparent" />
                  ) : !signedUrl ? (
                    <div className="p-8 text-center text-xs text-gray-500">
                      Não foi possível carregar a visualização. Use o botão de download acima.
                    </div>
                  ) : currentFile.kind === "pdf" ? (
                    <iframe
                      src={signedUrl}
                      title={currentFile.name}
                      className="h-[520px] w-full bg-white"
                    />
                  ) : currentFile.kind === "image" ? (
                    <div className="flex h-[520px] w-full items-center justify-center overflow-auto p-4">
                      <img
                        src={signedUrl}
                        alt={currentFile.name}
                        style={{ transform: `scale(${zoom / 100})`, transformOrigin: "center" }}
                        className="max-h-full max-w-full rounded object-contain transition-transform duration-150"
                      />
                    </div>
                  ) : (
                    <div className="flex h-[520px] w-full flex-col">
                      {xmlPayload?.raw ? (
                        <pre className="flex-1 overflow-auto p-4 text-[11px] leading-relaxed text-gray-300 font-mono">
                          {xmlPayload.raw}
                        </pre>
                      ) : (
                        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                          <FileCode2 size={36} className="text-[#e8b82a]" />
                          <div>
                            <p className="text-sm font-medium text-white">{currentFile.name}</p>
                            <p className="mt-1 text-xs text-gray-500">Arquivo XML da nota fiscal eletrônica</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleDownload(currentFile.path, currentFile.name)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a017] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#e8b82a]"
                            >
                              <Download size={13} /> Baixar XML
                            </button>
                            <a
                              href={signedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3a3a3a] px-3 py-1.5 text-xs text-gray-300 hover:border-[#d4a017] hover:text-[#d4a017]"
                            >
                              <ExternalLink size={13} /> Abrir XML
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Cards de dados à direita */}
              <div className="lg:col-span-6">
                {renderDetailsCards(false)}
              </div>
            </div>
          )}

          {activeTab === "details" && renderDetailsCards(true)}

          {activeTab === "history" && (
            <div className="rounded-xl border border-[#262626] bg-[#18181a] p-5">
              <h3 className="mb-4 text-sm font-semibold text-white">Linha do tempo do documento</h3>
              <ol className="relative space-y-5 border-l border-[#2e2e30] pl-5 text-xs">
                <li>
                  <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-[#e8b82a]" />
                  <p className="font-semibold text-white">Nota anexada ao sistema</p>
                  <p className="mt-0.5 text-gray-400">
                    Por <span className="text-gray-200">{invoice.profile?.full_name ?? "Usuário"}</span> em{" "}
                    <span className="tabular-nums text-gray-200">{formatDateTime(invoice.created_at)}</span>
                  </p>
                </li>
                <li>
                  <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-[#3a3a3e]" />
                  <p className="font-semibold text-white">Data de emissão informada</p>
                  <p className="mt-0.5 text-gray-400 tabular-nums">{formatDate(invoice.issue_date)}</p>
                </li>
                {invoice.sale?.sale_number && (
                  <li>
                    <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <p className="font-semibold text-white">Vinculada à venda {invoice.sale.sale_number}</p>
                    {invoice.sale.client_name && (
                      <p className="mt-0.5 text-gray-400">Cliente: {invoice.sale.client_name}</p>
                    )}
                  </li>
                )}
                <li>
                  <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-[#3a3a3e]" />
                  <p className="font-semibold text-white">
                    Arquivos vinculados ({availableFiles.length})
                  </p>
                  <p className="mt-0.5 text-gray-400">
                    {availableFiles.length > 0
                      ? availableFiles.map((f) => f.name).join(" • ")
                      : "Nenhum arquivo anexado"}
                  </p>
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Rodapé informativo */}
        <div className="border-t border-[#242426] px-5 py-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-[#d4a017]/30 bg-[#1a1812] px-3.5 py-2 text-[11px] text-gray-300">
            <Info size={14} className="flex-shrink-0 text-[#e8b82a]" />
            <span>
              Consulta documental: esta tela exibe os dados da nota fiscal anexada para fins de consulta e arquivamento. A remoção do documento no sistema não cancela a nota na SEFAZ.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
