import type { InvoiceStatus } from "@/types/database";

export interface ParsedNfeData {
  invoice_number?: string;
  series?: string;
  access_key?: string;
  issue_date?: string;
  client_name?: string;
  amount?: number;
  status?: InvoiceStatus;
  items_count?: number;
}

function findFirstByLocalName(root: Document | Element, localName: string): Element | null {
  const all = root.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName === localName) {
      return el;
    }
  }
  return null;
}

function getTagText(root: Document | Element | null, tagName: string): string | undefined {
  if (!root) return undefined;
  const el = findFirstByLocalName(root, tagName);
  const text = el?.textContent?.trim();
  return text || undefined;
}

export function parseNfeXml(xmlContent: string): ParsedNfeData | null {
  if (!xmlContent || !xmlContent.trim().startsWith("<")) {
    return null;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlContent, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    return null;
  }

  const infNFe = findFirstByLocalName(doc, "infNFe");
  const ide = findFirstByLocalName(infNFe ?? doc, "ide");
  const dest = findFirstByLocalName(infNFe ?? doc, "dest");
  const icmsTot = findFirstByLocalName(infNFe ?? doc, "ICMSTot");
  const infProt = findFirstByLocalName(doc, "infProt");

  const invoiceNumber = getTagText(ide, "nNF");
  const series = getTagText(ide, "serie");

  let accessKey = getTagText(infProt, "chNFe");
  if (!accessKey && infNFe) {
    const rawId = infNFe.getAttribute("Id") ?? "";
    const digits = rawId.replace(/^NFe/i, "").replace(/\D/g, "");
    if (digits.length === 44) {
      accessKey = digits;
    }
  }

  const rawDate = getTagText(ide, "dhEmi") ?? getTagText(ide, "dEmi");
  let issueDate: string | undefined;
  if (rawDate) {
    const match = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) issueDate = match[1];
  }

  const clientName = getTagText(dest, "xNome");

  const rawAmount = getTagText(icmsTot, "vNF");
  const parsedAmount = rawAmount ? parseFloat(rawAmount.replace(",", ".")) : NaN;
  const amount = Number.isFinite(parsedAmount) ? parsedAmount : undefined;

  const cStat = getTagText(infProt, "cStat");
  let status: InvoiceStatus | undefined;
  if (cStat === "100" || cStat === "150") {
    status = "authorized";
  } else if (cStat === "101" || cStat === "135" || cStat === "151") {
    status = "cancelled";
  }

  if (!invoiceNumber && !accessKey && amount === undefined) {
    return null;
  }

  const detNodes = (infNFe ?? doc).getElementsByTagName("*");
  let itemsCount = 0;
  for (let i = 0; i < detNodes.length; i++) {
    const el = detNodes[i];
    if (el.localName === "det" || el.tagName === "det") {
      itemsCount++;
    }
  }

  return {
    invoice_number: invoiceNumber,
    series,
    access_key: accessKey,
    issue_date: issueDate,
    client_name: clientName,
    amount,
    status,
    ...(itemsCount > 0 ? { items_count: itemsCount } : {}),
  };
}

export interface NfeXmlProduct {
  code: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface NfeXmlDetails {
  issuer?: {
    name?: string;
    cnpj?: string;
    ie?: string;
  };
  recipient?: {
    name?: string;
    document?: string;
  };
  products: NfeXmlProduct[];
  totals?: {
    productsValue?: number;
    discount?: number;
    icmsBase?: number;
    icmsValue?: number;
    totalValue?: number;
  };
}

function parseNumericTag(root: Document | Element | null, tagName: string): number | undefined {
  const raw = getTagText(root, tagName);
  if (!raw) return undefined;
  const num = parseFloat(raw.replace(",", "."));
  return Number.isFinite(num) ? num : undefined;
}

export function formatBrDocument(raw?: string): string | undefined {
  if (!raw) return undefined;
  const d = raw.replace(/\D/g, "");
  if (d.length === 14) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
  if (d.length === 11) {
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }
  return raw;
}

export function parseNfeXmlDetails(xmlContent: string): NfeXmlDetails | null {
  if (!xmlContent || !xmlContent.trim().startsWith("<")) return null;

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlContent, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) return null;

  const infNFe = findFirstByLocalName(doc, "infNFe") ?? doc;
  const emit = findFirstByLocalName(infNFe, "emit");
  const dest = findFirstByLocalName(infNFe, "dest");
  const icmsTot = findFirstByLocalName(infNFe, "ICMSTot");

  const products: NfeXmlProduct[] = [];
  const all = infNFe.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === "det" || el.tagName === "det") {
      const prod = findFirstByLocalName(el, "prod");
      if (!prod) continue;
      products.push({
        code: getTagText(prod, "cProd") ?? "—",
        description: getTagText(prod, "xProd") ?? "Item",
        quantity: parseNumericTag(prod, "qCom") ?? 1,
        unitPrice: parseNumericTag(prod, "vUnCom") ?? 0,
        totalPrice: parseNumericTag(prod, "vProd") ?? 0,
      });
    }
  }

  return {
    issuer: emit
      ? {
          name: getTagText(emit, "xNome") ?? getTagText(emit, "xFant"),
          cnpj: formatBrDocument(getTagText(emit, "CNPJ")),
          ie: getTagText(emit, "IE"),
        }
      : undefined,
    recipient: dest
      ? {
          name: getTagText(dest, "xNome"),
          document: formatBrDocument(getTagText(dest, "CNPJ") ?? getTagText(dest, "CPF")),
        }
      : undefined,
    products,
    totals: icmsTot
      ? {
          productsValue: parseNumericTag(icmsTot, "vProd"),
          discount: parseNumericTag(icmsTot, "vDesc") ?? 0,
          icmsBase: parseNumericTag(icmsTot, "vBC"),
          icmsValue: parseNumericTag(icmsTot, "vICMS"),
          totalValue: parseNumericTag(icmsTot, "vNF"),
        }
      : undefined,
  };
}
