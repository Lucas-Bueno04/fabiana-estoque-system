import type { ParsedNfeData } from "./nfeXmlParser";

function formatInvoiceNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10);
  if (!Number.isFinite(num)) return digits;
  return String(num).padStart(Math.min(6, Math.max(digits.length, 6)), "0");
}

function parseBrDate(ddmmyyyy: string): string | undefined {
  const match = ddmmyyyy.match(/^(\d{2})[/.-](\d{2})[/.-](\d{4})$/);
  if (!match) return undefined;
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) {
    return undefined;
  }
  return `${yyyy}-${mm}-${dd}`;
}

function parseBrAmount(raw: string): number | undefined {
  const cleaned = raw.replace(/[^\d.,]/g, "");
  if (!cleaned) return undefined;
  // Formato brasileiro: 12.519,50 -> 12519.50
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * Decodifica uma Chave de Acesso de NF-e/NFC-e (44 dígitos, padrão SEFAZ):
 * - Posições 20..22: Modelo ('55' = NF-e, '65' = NFC-e)
 * - Posições 22..25: Série (3 dígitos)
 * - Posições 25..34: Número da NF (9 dígitos, > 0)
 */
export function parseAccessKey(raw: string): Pick<ParsedNfeData, "access_key" | "series" | "invoice_number"> | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 44) return null;

  const model = digits.slice(20, 22);
  if (model !== "55" && model !== "65") return null;

  const series = digits.slice(22, 25);
  const rawNumber = digits.slice(25, 34);
  if (parseInt(rawNumber, 10) <= 0) return null;

  const invoiceNumber = formatInvoiceNumber(rawNumber);

  return {
    access_key: digits,
    series,
    invoice_number: invoiceNumber,
  };
}

/**
 * Tenta extrair número da nota, chave de acesso e data a partir do nome do arquivo.
 */
export function parseInvoiceFileName(fileName: string): ParsedNfeData {
  const result: ParsedNfeData = {};
  const baseName = fileName.replace(/\.[^.]+$/, "");

  // 1. Chave de acesso de 44 dígitos no nome do arquivo
  const keyMatch = baseName.match(/(?:^|\D)(\d{44})(?:\D|$)/);
  if (keyMatch) {
    const fromKey = parseAccessKey(keyMatch[1]);
    if (fromKey) Object.assign(result, fromKey);
  }

  // 2. Padrões comuns de número no nome: NF_000123, NFe-12345, INV_124, Nota 456
  if (!result.invoice_number) {
    const numMatch = baseName.match(/(?:nf-?e?|nota|inv(?:oice)?)[_\s-]*0*(\d{1,9})/i);
    if (numMatch) {
      result.invoice_number = formatInvoiceNumber(numMatch[1]);
    }
  }

  // 3. Data ISO no nome: 2026-12-14
  const isoDate = baseName.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoDate) {
    result.issue_date = isoDate[1];
  } else {
    const brDate = baseName.match(/(\d{2}-\d{2}-\d{4})/);
    if (brDate) {
      result.issue_date = parseBrDate(brDate[1]);
    }
  }

  return result;
}

/**
 * Extrai metadados de texto bruto extraído de um PDF de DANFE / NF-e / NFS-e.
 */
export function parseDanfeText(rawText: string): ParsedNfeData {
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text) return {};

  const result: ParsedNfeData = {};

  // 1. Chave de acesso (44 dígitos, com ou sem espaços a cada 4 dígitos)
  const keyRegex = /(?:\d{4}[\s.-]?){10}\d{4}/g;
  const keyMatches = text.match(keyRegex);
  if (keyMatches) {
    for (const candidate of keyMatches) {
      const fromKey = parseAccessKey(candidate);
      if (fromKey) {
        Object.assign(result, fromKey);
        break;
      }
    }
  }

  // 2. Número da Nota (caso não tenha sido extraído da chave NF-e)
  if (!result.invoice_number) {
    const nfPatterns = [
      // DANFSe (NFS-e Nacional / Prefeituras)
      /N[ÚU]MERO\s+DA\s+NFS-?e\s*[:.]?\s*0*(\d{1,9})\b/i,
      // Número da Nota explícito
      /N[ÚU]MERO\s+DA\s+NOTA(?:\s+FISCAL)?\s*[:.]?\s*0*(\d{1,3}(?:\.\d{3})+|\d{1,9})\b/i,
      // NF-e Nº 000.123.456
      /NF-?e\s+N[º°.]?\s*[:.]?\s*0*(\d{1,3}(?:\.\d{3})+|\d{1,9})\b/i,
      // DANFE clássico com ponto de milhar: Nº 000.123 ou Nº 000.123.456 (evita números de endereço)
      /N[º°]\s*[:.]?\s*0*(\d{1,3}(?:\.\d{3})+)\b/i,
    ];
    for (const regex of nfPatterns) {
      const m = text.match(regex);
      if (m) {
        const formatted = formatInvoiceNumber(m[1]);
        if (formatted && parseInt(formatted, 10) > 0) {
          result.invoice_number = formatted;
          break;
        }
      }
    }
  }

  // 3. Série (caso não tenha sido extraída da chave)
  if (!result.series) {
    const serieMatch = text.match(/S[ÉE]RIE(?:\s+DA\s+DPS)?\s*[:.]?\s*(\d{1,3})\b/i);
    if (serieMatch) {
      result.series = serieMatch[1].padStart(3, "0");
    }
  }

  // 4. Data de Emissão
  const emissionMatch = text.match(
    /(?:DATA\s+(?:E\s+HORA\s+)?(?:DA\s+)?EMISS[ÃA]O(?:\s+DA\s+NFS-?e)?|EMITID[AO]\s+EM|EMISS[ÃA]O)\s*[:.]?\s*(\d{2}\/\d{2}\/\d{4})/i
  );
  if (emissionMatch) {
    result.issue_date = parseBrDate(emissionMatch[1]);
  } else {
    const anyDate = text.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
    if (anyDate) {
      result.issue_date = parseBrDate(anyDate[1]);
    }
  }

  // 5. Valor Total da Nota (NF-e e NFS-e / DANFSe)
  const amountPatterns = [
    /VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?e\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /VALOR\s+TOTAL\s+DA\s+NFS-?e\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /VALOR\s+DA\s+OPERA[ÇC][ÃA]O(?:\s*[-–]\s*SERVI[ÇC]O)?\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /VALOR\s+DO\s+SERVI[ÇC]O\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /VALOR\s+TOTAL\s+DA\s+NOTA\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /VALOR\s+TOTAL\s+DA\s+NF\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /TOTAL\s+DA\s+NOTA\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /VALOR\s+TOTAL\s*[:.]?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    // DANFSe onde cabeçalhos de coluna ficam juntos antes do primeiro "R$ X.XXX,XX"
    /VALOR\s+(?:TOTAL|L[ÍI]QUIDO)\s+DA\s+NFS-?e[^R]{0,120}?R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2})/i,
  ];
  for (const regex of amountPatterns) {
    const m = text.match(regex);
    if (m) {
      const parsed = parseBrAmount(m[1]);
      if (parsed !== undefined) {
        result.amount = parsed;
        break;
      }
    }
  }

  // 6. Cliente / Destinatário (NF-e) ou Tomador do Serviço (NFS-e / DANFSe)
  const destSection = text.match(
    /DESTINAT[ÁA]RIO\s*\/?\s*REMETENTE.*?NOME\s*\/?\s*RAZ[ÃA]O\s+SOCIAL\s*[:.]?\s*([A-ZÀ-Ú0-9][A-ZÀ-Úa-zà-ú0-9\s.&'-]{2,70}?)(?=\s+(?:CNPJ|CPF|ENDERE|BAIRRO|CEP|DATA|MUNIC|FONE|\d{2}\.\d{3}\.\d{3}))/i
  );
  if (destSection?.[1]) {
    result.client_name = destSection[1].trim();
  } else {
    const tomadorSection = text.match(
      /TOMADOR(?:\s*[-/]\s*ADQUIRENTE|\s+DO\s+SERVI[ÇC]O)?.*?NOME\s*\/?\s*(?:NOME\s+EMPRESARIAL|RAZ[ÃA]O\s+SOCIAL)\s*[:.]?\s*([A-ZÀ-Ú0-9][A-ZÀ-Úa-zà-ú0-9\s.&'-]{2,70}?)(?=\s+(?:CNPJ|CPF|ENDERE|BAIRRO|CEP|E-?MAIL|MUNIC|TELEFONE|FONE|\d{2}\.\d{3}\.\d{3}))/i
    );
    if (tomadorSection?.[1]) {
      result.client_name = tomadorSection[1].trim();
    }
  }

  // 7. Situação padrão para DANFE autorizado
  if (Object.keys(result).length > 0) {
    result.status = /CANCELAD[AO]/i.test(text) ? "cancelled" : "authorized";
  }

  return result;
}

/**
 * Extrai texto de um arquivo PDF no navegador via pdfjs-dist e interpreta os dados da nota.
 */
export async function extractInvoiceDataFromPdf(file: File): Promise<ParsedNfeData> {
  const fromName = parseInvoiceFileName(file.name);

  try {
    const pdfjs = await import("pdfjs-dist");
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
    }

    const buffer = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
    const maxPages = Math.min(doc.numPages, 2);
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .filter(Boolean);
      pageTexts.push(strings.join(" "));
    }

    const fromPdf = parseDanfeText(pageTexts.join(" "));
    return {
      ...fromName,
      ...fromPdf,
    };
  } catch {
    return fromName;
  }
}
