import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  FileText,
  FileCode2,
  Image as ImageIcon,
  CheckCircle2,
  Sparkles,
  FolderOpen,
  Trash2,
  Eye,
  DollarSign,
  Package,
  Calendar,
  CloudUpload,
  Loader2,
  Receipt,
  User,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCreateInvoice, useUpdateInvoice, useUploadInvoiceFile } from "@/hooks/useInvoices";
import { useSales } from "@/hooks/useSales";
import { detectInvoiceFileKind, type InvoiceFileKind } from "@/services/invoicesService";
import { parseNfeXml, type ParsedNfeData } from "@/lib/nfeXmlParser";
import {
  extractInvoiceDataFromPdf,
  parseAccessKey,
  parseInvoiceFileName,
} from "@/lib/invoiceAutoFill";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, InvoiceCurrency, InvoiceType } from "@/types/database";
import { toast } from "sonner";

const schema = z.object({
  invoice_number: z.string().min(1, "Número da nota obrigatório"),
  series: z.string().optional(),
  access_key: z.string().optional(),
  issue_date: z.string().min(1, "Data de emissão obrigatória"),
  client_name: z.string().optional(),
  amount: z.coerce.number().min(0, "Valor inválido"),
  currency: z.enum(["BRL", "USD"]),
  type: z.enum(["entry", "exit"]),
  sale_id: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = {
  invoice_number: string;
  series?: string;
  access_key?: string;
  issue_date: string;
  client_name?: string;
  amount: number;
  currency: InvoiceCurrency;
  type: InvoiceType;
  sale_id?: string;
  notes?: string;
};

interface Props {
  open: boolean;
  onClose: () => void;
  invoice?: Invoice | null;
  defaultType?: InvoiceType;
}

interface PendingFiles {
  pdf: File | null;
  xml: File | null;
  image: File | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function NfeScrollIllustration() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 260 175"
      fill="none"
      className="pointer-events-none select-none h-full w-auto"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="nfeAmbientGlow" cx="72%" cy="55%" r="58%">
          <stop offset="0%" stopColor="#d4a017" stopOpacity="0.48" />
          <stop offset="45%" stopColor="#a6780a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#1b1b1d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nfeWave1" x1="20" y1="140" x2="255" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d4a017" stopOpacity="0" />
          <stop offset="50%" stopColor="#f5c842" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fde068" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="nfePaper" x1="125" y1="30" x2="185" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8d878" />
          <stop offset="28%" stopColor="#d7ad47" />
          <stop offset="70%" stopColor="#8d6e2a" />
          <stop offset="100%" stopColor="#5e4718" />
        </linearGradient>
        <linearGradient id="nfeTopCurl" x1="185" y1="36" x2="212" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b88d2c" />
          <stop offset="100%" stopColor="#594112" />
        </linearGradient>
        <linearGradient id="nfeBottomRoll" x1="88" y1="115" x2="178" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fae08a" />
          <stop offset="40%" stopColor="#cf9f32" />
          <stop offset="100%" stopColor="#7a5a18" />
        </linearGradient>
        <linearGradient id="nfeRing" x1="152" y1="95" x2="204" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff0a6" />
          <stop offset="50%" stopColor="#f0bd35" />
          <stop offset="100%" stopColor="#b8860b" />
        </linearGradient>
        <filter id="nfeSoftShadow" x="60" y="20" width="175" height="150" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>

      <rect x="0" y="0" width="260" height="175" fill="url(#nfeAmbientGlow)" />
      <path
        d="M25 145 C85 110, 120 42, 255 18 L255 68 C165 82, 130 135, 60 165 Z"
        fill="url(#nfeWave1)"
      />
      <path
        d="M50 95 C115 35, 175 28, 258 48"
        stroke="#f5c842"
        strokeOpacity="0.18"
        strokeWidth="1.2"
      />
      <path
        d="M85 162 C155 142, 200 105, 258 75"
        stroke="#fde068"
        strokeOpacity="0.16"
        strokeWidth="1"
      />

      <circle cx="222" cy="48" r="1.6" fill="#fff0a6" opacity="0.85" />
      <circle cx="238" cy="26" r="1.1" fill="#fde068" opacity="0.55" />
      <circle cx="102" cy="52" r="1" fill="#fde068" opacity="0.4" />
      <circle cx="242" cy="112" r="1.2" fill="#f5c842" opacity="0.45" />

      <g filter="url(#nfeSoftShadow)">
        <path d="M196 42 C207 43 213 51 209 61 L195 62 Z" fill="url(#nfeTopCurl)" />
        <path
          d="M126 36 C128 31 134 28 140 29 L197 39 C203 40 206 46 204 52 L179 132 C177 139 170 142 163 141 L97 129 C91 128 88 122 91 116 L126 36 Z"
          fill="url(#nfePaper)"
        />
        <path
          d="M133 32 L197 42"
          stroke="#fff2b2"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M84 118 C86 111 94 107 102 109 L169 121 C177 123 181 130 179 138 C176 145 168 149 160 147 L93 135 C85 133 81 125 84 118 Z"
          fill="url(#nfeBottomRoll)"
        />
        <path
          d="M95 113 L165 126"
          stroke="#594010"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x="136"
          y="63"
          fill="#4a3813"
          fillOpacity="0.82"
          fontSize="20"
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
          transform="rotate(9.5 136 63)"
        >
          NF-e
        </text>
        <line x1="127" y1="77" x2="177" y2="85" stroke="#4a3813" strokeOpacity="0.52" strokeWidth="4" strokeLinecap="round" />
        <line x1="122" y1="90" x2="167" y2="97" stroke="#4a3813" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <line x1="117" y1="103" x2="152" y2="109" stroke="#4a3813" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
      </g>

      <g>
        <circle cx="179" cy="121" r="22" fill="#2c220c" fillOpacity="0.62" stroke="url(#nfeRing)" strokeWidth="3.2" />
        <path
          d="M169.5 121.5 L176 128 L189.5 114"
          stroke="#fde68a"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function InvoiceFormModal({ open, onClose, invoice, defaultType = "exit" }: Props) {
  const isEdit = !!invoice;
  const createMut = useCreateInvoice();
  const updateMut = useUpdateInvoice();
  const uploadMut = useUploadInvoiceFile();
  const { data: sales = [] } = useSales();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<PendingFiles>({ pdf: null, xml: null, image: null });
  const [removedExisting, setRemovedExisting] = useState<Record<InvoiceFileKind, boolean>>({
    pdf: false,
    xml: false,
    image: false,
  });
  const [autoFillInfo, setAutoFillInfo] = useState<string | null>(null);
  const [xmlItemsCount, setXmlItemsCount] = useState<number | null>(null);
  const [parsingKind, setParsingKind] = useState<InvoiceFileKind | null>(null);
  const [uploadingKind, setUploadingKind] = useState<InvoiceFileKind | null>(null);
  const [showDetails, setShowDetails] = useState<boolean>(isEdit);

  const { register, handleSubmit, setValue, getValues, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as never,
    defaultValues: invoice
      ? {
          invoice_number: invoice.invoice_number,
          series: invoice.series ?? "",
          access_key: invoice.access_key ?? "",
          issue_date: invoice.issue_date,
          client_name: invoice.client_name ?? "",
          amount: invoice.amount,
          currency: invoice.currency,
          type: invoice.type ?? "exit",
          sale_id: invoice.sale_id ?? "",
          notes: invoice.notes ?? "",
        }
      : {
          invoice_number: "",
          series: "001",
          access_key: "",
          issue_date: new Date().toISOString().split("T")[0],
          client_name: "",
          amount: 0,
          currency: "BRL",
          type: defaultType,
          sale_id: "",
          notes: "",
        },
  });

  const watchedAmount = watch("amount");
  const watchedCurrency = watch("currency");
  const watchedIssueDate = watch("issue_date");
  const watchedClientName = watch("client_name");
  const watchedInvoiceNumber = watch("invoice_number");
  const watchedType = watch("type");
  const isEntry = watchedType === "entry";

  function applyParsedData(parsed: ParsedNfeData, overwrite = true): number {
    let filled = 0;
    if (parsed.invoice_number && (overwrite || !getValues("invoice_number"))) {
      setValue("invoice_number", parsed.invoice_number, { shouldValidate: true });
      filled++;
    }
    if (parsed.series && (overwrite || !getValues("series"))) {
      setValue("series", parsed.series);
      filled++;
    }
    if (parsed.access_key && (overwrite || !getValues("access_key"))) {
      setValue("access_key", parsed.access_key);
      filled++;
    }
    if (parsed.issue_date && (overwrite || !getValues("issue_date"))) {
      setValue("issue_date", parsed.issue_date, { shouldValidate: true });
      filled++;
    }
    if (parsed.client_name && (overwrite || !getValues("client_name"))) {
      setValue("client_name", parsed.client_name);
      filled++;
    }
    if (parsed.amount !== undefined && (overwrite || !getValues("amount"))) {
      setValue("amount", parsed.amount, { shouldValidate: true });
      filled++;
    }
    if (filled > 0) {
      setValue("currency", "BRL");
    }
    if (parsed.items_count !== undefined) {
      setXmlItemsCount(parsed.items_count);
    }
    return filled;
  }

  async function processSelectedFiles(selectedList: FileList | File[]) {
    const arr = Array.from(selectedList);
    for (const file of arr) {
      const kind = detectInvoiceFileKind(file);
      if (!kind) {
        toast.error(`Arquivo "${file.name}" não suportado. Use PDF, XML, JPG, PNG ou WEBP.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" excede o limite de 10 MB.`);
        continue;
      }

      setFiles((prev) => ({ ...prev, [kind]: file }));
      setRemovedExisting((prev) => ({ ...prev, [kind]: false }));

      if (kind === "xml") {
        setParsingKind("xml");
        try {
          const text = await file.text();
          const parsed = parseNfeXml(text);
          if (parsed) {
            applyParsedData(parsed, true);
            setAutoFillInfo(
              `XML lido automaticamente${parsed.invoice_number ? ` (NF ${parsed.invoice_number})` : ""}. Já está pronto para anexar!`
            );
          } else {
            const fromName = parseInvoiceFileName(file.name);
            const count = applyParsedData(fromName, false);
            if (count === 0) setShowDetails(true);
            setAutoFillInfo("XML fora do padrão NF-e. Revise os dados da nota antes de anexar.");
          }
        } catch {
          setShowDetails(true);
          setAutoFillInfo("Não foi possível ler o XML. Revise os dados da nota antes de anexar.");
        } finally {
          setParsingKind(null);
        }
      } else if (kind === "pdf") {
        // XML tem prioridade se já estiver anexado; caso contrário extrai do PDF automaticamente
        setParsingKind("pdf");
        try {
          const parsed = await extractInvoiceDataFromPdf(file);
          const count = applyParsedData(parsed, !files.xml);
          if (count > 0) {
            setAutoFillInfo(
              `PDF lido automaticamente${parsed.invoice_number ? ` (NF ${parsed.invoice_number})` : ""}. Confira o resumo ao lado ou clique em Anexar Nota.`
            );
            if (!getValues("invoice_number")) {
              setShowDetails(true);
            }
          } else if (!files.xml) {
            setShowDetails(true);
            setAutoFillInfo("PDF escaneado sem texto selecionável. Informe o número e valor da nota abaixo.");
          }
        } finally {
          setParsingKind(null);
        }
      } else if (kind === "image") {
        const fromName = parseInvoiceFileName(file.name);
        const count = applyParsedData(fromName, !files.xml && !files.pdf);
        if (count > 0 && getValues("invoice_number")) {
          setAutoFillInfo(
            `Dados identificados pelo nome do arquivo (NF ${getValues("invoice_number")}).`
          );
        } else if (!getValues("invoice_number")) {
          setShowDetails(true);
        }
      }
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      void processSelectedFiles(e.dataTransfer.files);
    }
  }

  function handleClearFiles() {
    setFiles({ pdf: null, xml: null, image: null });
    setAutoFillInfo(null);
    setXmlItemsCount(null);
    if (isEdit) {
      setRemovedExisting({
        pdf: !!invoice?.pdf_name,
        xml: !!invoice?.xml_name,
        image: !!invoice?.image_name,
      });
    }
  }

  function handlePreviewLocalFile(file: File) {
    const url = URL.createObjectURL(file);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function handleSaleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const saleId = e.target.value;
    setValue("sale_id", saleId);
    if (!saleId) return;
    const found = sales.find((s) => s.id === saleId);
    if (!found) return;
    if (!getValues("client_name") && found.client_name) {
      setValue("client_name", found.client_name);
    }
    if (!getValues("amount")) {
      const currency = getValues("currency");
      setValue("amount", currency === "BRL" ? found.total_brl : found.total_usd);
    }
  }

  function handleAccessKeyChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    setValue("access_key", raw);
    const decoded = parseAccessKey(raw);
    if (decoded) {
      if (decoded.invoice_number) setValue("invoice_number", decoded.invoice_number, { shouldValidate: true });
      if (decoded.series) setValue("series", decoded.series);
      setAutoFillInfo(`Nº da nota (${decoded.invoice_number}) e série (${decoded.series}) extraídos da chave de acesso.`);
    }
  }

  async function onSubmit(data: FormData) {
    const hasAnyFile =
      !!files.pdf ||
      !!files.xml ||
      !!files.image ||
      (!!invoice?.pdf_path && !removedExisting.pdf) ||
      (!!invoice?.xml_path && !removedExisting.xml) ||
      (!!invoice?.image_path && !removedExisting.image);

    if (!isEdit && !hasAnyFile) {
      toast.error("Anexe ao menos um arquivo (PDF, XML ou imagem) da nota.");
      return;
    }

    try {
      const basePayload = {
        ...data,
        status: invoice?.status ?? ("authorized" as const),
        sale_id: data.type === "entry" ? undefined : data.sale_id,
        pdf_path: removedExisting.pdf ? null : invoice?.pdf_path ?? null,
        pdf_name: removedExisting.pdf ? null : invoice?.pdf_name ?? null,
        xml_path: removedExisting.xml ? null : invoice?.xml_path ?? null,
        xml_name: removedExisting.xml ? null : invoice?.xml_name ?? null,
        image_path: removedExisting.image ? null : invoice?.image_path ?? null,
        image_name: removedExisting.image ? null : invoice?.image_name ?? null,
      };

      const saved = isEdit
        ? await updateMut.mutateAsync({ id: invoice!.id, payload: basePayload })
        : await createMut.mutateAsync(basePayload);

      const uploadEntries = (["pdf", "xml", "image"] as InvoiceFileKind[])
        .map((kind) => ({ kind, file: files[kind] }))
        .filter((entry): entry is { kind: InvoiceFileKind; file: File } => !!entry.file);

      if (uploadEntries.length > 0) {
        const uploadedPatch: Record<string, string> = {};
        const failedNames: string[] = [];

        for (const { kind, file } of uploadEntries) {
          setUploadingKind(kind);
          try {
            const res = await uploadMut.mutateAsync({ file, invoiceId: saved.id, kind });
            uploadedPatch[`${kind}_path`] = res.path;
            uploadedPatch[`${kind}_name`] = res.name;
          } catch {
            failedNames.push(file.name);
          }
        }
        setUploadingKind(null);

        if (Object.keys(uploadedPatch).length > 0) {
          await updateMut.mutateAsync({ id: saved.id, payload: uploadedPatch });
        }

        if (failedNames.length > 0) {
          toast.warning(
            `Nota salva, mas falhou o envio de: ${failedNames.join(", ")}. Edite a nota para tentar novamente.`
          );
          onClose();
          return;
        }
      }

      toast.success(isEdit ? "Nota atualizada com sucesso." : "Nota anexada com sucesso.");
      onClose();
    } catch (err) {
      setUploadingKind(null);
      console.error("Erro ao salvar nota:", err);
      const rawErr = err as { message?: string; details?: string; code?: string } | null;
      const msg =
        err instanceof Error
          ? err.message
          : rawErr?.message || rawErr?.details || "";
      if (
        rawErr?.code === "42P01" ||
        rawErr?.code === "PGRST205" ||
        /Could not find the table.*invoices|relation.*invoices.*does not exist/i.test(msg)
      ) {
        toast.error(
          "A tabela 'invoices' ainda não foi criada no Supabase. Execute supabase/migrations/002_invoices.sql no SQL Editor."
        );
      } else if (
        rawErr?.code === "42703" ||
        rawErr?.code === "PGRST204" ||
        /column.*type.*invoices|Could not find the 'type' column/i.test(msg)
      ) {
        toast.error(
          "A coluna 'type' ainda não existe na tabela 'invoices'. Execute supabase/migrations/003_invoices_type.sql no SQL Editor do Supabase."
        );
      } else {
        toast.error(`Erro ao salvar nota${msg ? `: ${msg}` : "."}`);
      }
    }
  }

  function handleFormSubmit() {
    void handleSubmit(onSubmit, () => {
      // Se faltar algum campo obrigatório, abre os detalhes automaticamente
      setShowDetails(true);
    })();
  }

  const isPending = createMut.isPending || updateMut.isPending || uploadMut.isPending || parsingKind !== null;

  const saleOptions = sales.map((s) => ({
    value: s.id,
    label: `${s.sale_number}${s.client_name ? ` — ${s.client_name}` : ""} (US$ ${s.total_usd.toFixed(2)})`,
  }));

  const attachedSlots = (
    [
      {
        kind: "xml" as InvoiceFileKind,
        badge: "XML",
        icon: <FileCode2 size={15} className="text-[#e8b82a]" />,
        newFile: files.xml,
        existingName: removedExisting.xml ? null : invoice?.xml_name ?? null,
      },
      {
        kind: "pdf" as InvoiceFileKind,
        badge: "PDF",
        icon: <FileText size={15} className="text-red-400" />,
        newFile: files.pdf,
        existingName: removedExisting.pdf ? null : invoice?.pdf_name ?? null,
      },
      {
        kind: "image" as InvoiceFileKind,
        badge: "IMG",
        icon: <ImageIcon size={15} className="text-sky-400" />,
        newFile: files.image,
        existingName: removedExisting.image ? null : invoice?.image_name ?? null,
      },
    ]
  ).filter((slot) => slot.newFile || slot.existingName);

  const numericAmount = Number(watchedAmount);
  const formattedTotal = formatCurrency(Number.isFinite(numericAmount) ? numericAmount : 0, watchedCurrency || "BRL");
  const accessKeyField = register("access_key");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEdit
          ? "Editar Nota Fiscal"
          : isEntry
            ? "Anexar Nota de Entrada"
            : "Anexar Nota de Saída"
      }
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleFormSubmit}
            loading={isPending}
            icon={<CloudUpload size={15} />}
          >
            {isEdit
              ? "Salvar Alterações"
              : attachedSlots.length > 0
                ? `Anexar Nota (${attachedSlots.length})`
                : "Anexar Nota"}
          </Button>
        </>
      }
    >
      <form className="grid grid-cols-1 gap-5 lg:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
        {/* Coluna principal (esquerda) */}
        <div className="space-y-4 lg:col-span-2">
          {/* Card de Dropzone */}
          <div className="rounded-xl border border-[#262626] bg-[#141414] p-4">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer overflow-hidden rounded-xl border border-dashed px-6 py-7 transition-all ${
                dragging
                  ? "border-[#e8b82a] bg-[#1d1b15] shadow-[inset_0_0_40px_rgba(212,160,23,0.18)]"
                  : "border-[#52525b]/70 bg-[#1a1a1d] hover:border-[#d4a017]/70"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.xml,.jpg,.jpeg,.png,.webp,application/pdf,application/xml,text/xml,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) void processSelectedFiles(e.target.files);
                  e.target.value = "";
                }}
              />

              {/* Ilustração NF-e + brilho dourado ancorados à direita */}
              <div className="pointer-events-none absolute inset-y-0 right-0 hidden sm:flex items-center justify-end">
                <NfeScrollIllustration />
              </div>

              {/* Conteúdo centralizado na dropzone inteira */}
              <div className="relative z-10 flex flex-col items-center justify-center py-2 text-center">
                <p className="text-[15px] font-bold text-white">
                  Arraste e solte os arquivos aqui
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  ou clique para selecionar as notas fiscais
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#d4a017]/75 bg-[#161618]/90 px-4 py-2 text-xs font-semibold text-white shadow-[0_2px_10px_rgba(0,0,0,0.3)] transition-colors hover:border-[#f5c842] hover:bg-[#d4a017]/15"
                >
                  <FolderOpen size={15} className="text-[#e8b82a]" />
                  Selecionar Arquivos
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
              <span>Formatos aceitos: .xml (NF-e) • .pdf (DANFE) • .jpg, .png, .webp</span>
              <span>Tamanho máximo: 10 MB por arquivo</span>
            </div>

            {autoFillInfo && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#d4a017]/30 bg-[#d4a017]/10 px-3 py-2 text-xs text-[#f0c040]">
                <Sparkles size={14} className="flex-shrink-0" />
                <span>{autoFillInfo}</span>
              </div>
            )}
          </div>

          {/* Card Arquivos Selecionados */}
          <div className="rounded-xl border border-[#262626] bg-[#141414] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt size={15} className="text-[#e8b82a]" />
                <h3 className="text-sm font-semibold text-white">
                  Arquivos Selecionados ({attachedSlots.length})
                </h3>
              </div>
              {attachedSlots.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearFiles}
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#2e2e2e] bg-[#1a1a1a] px-2.5 py-1 text-xs text-gray-400 transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
                >
                  <Trash2 size={12} />
                  Limpar lista
                </button>
              )}
            </div>

            {attachedSlots.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#262626] bg-[#111] px-4 py-5 text-center text-xs text-gray-500">
                Nenhum arquivo selecionado. Arraste um XML ou PDF acima para preencher tudo automaticamente.
              </div>
            ) : (
              <div className="divide-y divide-[#222]">
                {attachedSlots.map((slot) => {
                  const isBusy = uploadingKind === slot.kind || parsingKind === slot.kind;
                  const busyLabel = parsingKind === slot.kind ? "Lendo..." : "Enviando...";
                  const fileName = slot.newFile ? slot.newFile.name : slot.existingName;
                  return (
                    <div
                      key={slot.kind}
                      className="flex flex-wrap items-center gap-3 py-2.5 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-[#2a2a2a] bg-[#1a1a1a]">
                          {slot.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-white">{fileName}</p>
                          <p className="text-[11px] text-gray-500">
                            {slot.newFile ? formatFileSize(slot.newFile.size) : `${slot.badge} salvo`}
                          </p>
                        </div>
                      </div>

                      <div className="hidden w-24 sm:block">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#262626]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isBusy
                                ? "w-2/3 animate-pulse bg-[#e8b82a]"
                                : "w-full bg-emerald-500"
                            }`}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs">
                        {isBusy ? (
                          <span className="inline-flex items-center gap-1 text-[#e8b82a]">
                            <Loader2 size={13} className="animate-spin" />
                            {busyLabel}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 size={13} />
                            {slot.newFile ? "Processado" : "Anexado"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {slot.newFile && (
                          <button
                            type="button"
                            onClick={() => handlePreviewLocalFile(slot.newFile!)}
                            className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-[#242424] hover:text-white"
                            title="Visualizar arquivo"
                          >
                            <Eye size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            if (slot.newFile) {
                              setFiles((prev) => ({ ...prev, [slot.kind]: null }));
                              if (slot.kind === "xml") {
                                setXmlItemsCount(null);
                              }
                            } else {
                              setRemovedExisting((prev) => ({ ...prev, [slot.kind]: true }));
                            }
                          }}
                          className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                          title="Remover arquivo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card Dados da Nota Fiscal — recolhido por padrão no cadastro novo */}
          <div className="rounded-xl border border-[#262626] bg-[#141414]">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#191919] rounded-xl"
            >
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal size={14} className="text-[#e8b82a] flex-shrink-0" />
                <span className="text-xs font-semibold text-white">
                  {showDetails ? "Dados da Nota Fiscal" : "Revisar ou editar dados manualmente"}
                </span>
                {!showDetails && watchedInvoiceNumber && (
                  <span className="hidden truncate rounded-full bg-[#d4a017]/15 px-2 py-0.5 text-[10px] font-medium text-[#e8b82a] sm:inline">
                    NF {watchedInvoiceNumber} · {formattedTotal}
                  </span>
                )}
              </div>
              <span className="text-gray-400 flex-shrink-0">
                {showDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </span>
            </button>

            {showDetails && (
              <div className="space-y-3.5 border-t border-[#222] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    label="Nº da Nota *"
                    placeholder="000123"
                    {...register("invoice_number")}
                    error={errors.invoice_number?.message}
                  />
                  <Input
                    label="Série"
                    placeholder="001"
                    {...register("series")}
                  />
                  <Input
                    label="Data de Emissão *"
                    type="date"
                    {...register("issue_date")}
                    error={errors.issue_date?.message}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    label={isEntry ? "Fornecedor / Emitente" : "Cliente / Destinatário"}
                    placeholder={isEntry ? "Nome do fornecedor" : "Nome do cliente"}
                    {...register("client_name")}
                  />
                  <Input
                    label="Valor Total *"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    {...register("amount")}
                    error={errors.amount?.message}
                  />
                  <Select
                    label="Moeda *"
                    {...register("currency")}
                    options={[
                      { value: "BRL", label: "BRL (R$)" },
                      { value: "USD", label: "USD (US$)" },
                    ]}
                  />
                </div>

                {!isEntry && (
                  <Select
                    label="Venda Vinculada (opcional)"
                    {...register("sale_id")}
                    onChange={handleSaleChange}
                    options={saleOptions}
                    placeholder="Sem vínculo (nota avulsa)"
                  />
                )}

                <Input
                  label="Chave de Acesso (44 dígitos — preenche nº e série)"
                  placeholder="Cole a chave de 44 dígitos..."
                  {...accessKeyField}
                  onChange={handleAccessKeyChange}
                />

                <Textarea
                  label="Observações"
                  placeholder="Informações adicionais sobre esta nota..."
                  {...register("notes")}
                />
              </div>
            )}
          </div>
        </div>

        {/* Coluna lateral direita — apenas Resumo da Importação */}
        <div className="lg:col-span-1">
          <div className="sticky top-0 rounded-xl border border-[#262626] bg-[#141414] p-4">
            <div className="mb-3 flex items-center gap-2">
              <FileText size={16} className="text-[#e8b82a]" />
              <h3 className="text-sm font-semibold text-white">Resumo da Importação</h3>
            </div>

            <div className="divide-y divide-[#222] text-xs">
              {/* Tipo da nota com alternância rápida */}
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <span className="text-gray-400">Tipo da nota</span>
                <div className="inline-flex rounded-lg border border-[#2a2a2c] bg-[#101012] p-0.5">
                  <button
                    type="button"
                    onClick={() => setValue("type", "entry")}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                      isEntry
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    <ArrowDownLeft size={12} /> Entrada
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue("type", "exit")}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                      !isEntry
                        ? "bg-[#d4a017]/20 text-[#e8b82a]"
                        : "text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    <ArrowUpRight size={12} /> Saída
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 py-2.5">
                <span className="flex items-center gap-2 text-gray-400">
                  <Receipt size={14} className="text-gray-500" />
                  Arquivos selecionados
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {attachedSlots.length}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-2.5">
                <span className="flex items-center gap-2 text-gray-400">
                  <DollarSign size={14} className="text-gray-500" />
                  Valor total da nota
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {formattedTotal}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-2.5">
                <span className="flex items-center gap-2 text-gray-400">
                  <Package size={14} className="text-gray-500" />
                  Itens identificados
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {xmlItemsCount ?? "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-2.5">
                <span className="flex items-center gap-2 text-gray-400">
                  <Calendar size={14} className="text-gray-500" />
                  Data da nota
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {watchedIssueDate ? formatDate(watchedIssueDate) : "—"}
                </span>
              </div>

              {watchedInvoiceNumber && (
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="flex items-center gap-2 text-gray-400">
                    <FileCode2 size={14} className="text-gray-500" />
                    Número NF
                  </span>
                  <span className="font-semibold text-white tabular-nums">
                    {watchedInvoiceNumber}
                  </span>
                </div>
              )}

              {watchedClientName && (
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="flex items-center gap-2 text-gray-400">
                    <User size={14} className="text-gray-500" />
                    {isEntry ? "Fornecedor" : "Cliente"}
                  </span>
                  <span className="max-w-[140px] truncate font-medium text-white" title={watchedClientName}>
                    {watchedClientName}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
