import { supabase } from "@/lib/supabase";
import type { Invoice, InvoiceCurrency, InvoiceStatus, InvoiceType } from "@/types/database";
import { auditService } from "./auditService";

export type InvoiceFileKind = "pdf" | "xml" | "image";

export interface InvoiceFilters {
  search?: string;
  from?: string;
  to?: string;
  userId?: string;
  currency?: InvoiceCurrency;
  status?: InvoiceStatus;
  type?: InvoiceType;
  format?: InvoiceFileKind;
}

export interface CreateInvoicePayload {
  invoice_number: string;
  series?: string;
  access_key?: string;
  issue_date: string;
  client_name?: string;
  amount: number;
  currency: InvoiceCurrency;
  status: InvoiceStatus;
  type?: InvoiceType;
  sale_id?: string;
  notes?: string;
  pdf_path?: string | null;
  pdf_name?: string | null;
  xml_path?: string | null;
  xml_name?: string | null;
  image_path?: string | null;
  image_name?: string | null;
}

const BUCKET = "invoice-files";
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_MAP: Record<InvoiceFileKind, Record<string, string>> = {
  pdf: { "application/pdf": "pdf" },
  xml: { "application/xml": "xml", "text/xml": "xml" },
  image: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
};

export function detectInvoiceFileKind(file: File): InvoiceFileKind | null {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type === "application/xml" || file.type === "text/xml" || name.endsWith(".xml")) return "xml";
  if (
    file.type === "image/jpeg" ||
    file.type === "image/png" ||
    file.type === "image/webp" ||
    /\.(jpe?g|png|webp)$/.test(name)
  ) {
    return "image";
  }
  return null;
}

export interface SyncInvoiceProductItem {
  product_id: string;
  quantity: number;
}

const INVOICE_BASE_SELECT = `
  *,
  profile:profiles(id, full_name),
  sale:sales(id, sale_number, client_name, total_usd, total_brl)
`;

const INVOICE_WITH_PRODUCTS_SELECT = `
  *,
  profile:profiles(id, full_name),
  sale:sales(id, sale_number, client_name, total_usd, total_brl),
  linked_products:invoice_products(
    id,
    invoice_id,
    product_id,
    quantity,
    created_at,
    product:products(id, name, code, category, image_url)
  )
`;

export const invoicesService = {
  async list(filters?: InvoiceFilters): Promise<Invoice[]> {
    const buildQuery = (selectClause: string) => {
      let q = supabase
        .from("invoices")
        .select(selectClause)
        .order("issue_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (filters?.from) q = q.gte("issue_date", filters.from);
      if (filters?.to) q = q.lte("issue_date", filters.to);
      if (filters?.userId) q = q.eq("user_id", filters.userId);
      if (filters?.currency) q = q.eq("currency", filters.currency);
      if (filters?.status) q = q.eq("status", filters.status);
      if (filters?.type) q = q.eq("type", filters.type);
      if (filters?.format === "pdf") q = q.not("pdf_path", "is", null);
      if (filters?.format === "xml") q = q.not("xml_path", "is", null);
      if (filters?.format === "image") q = q.not("image_path", "is", null);
      return q;
    };

    let { data, error } = await buildQuery(INVOICE_WITH_PRODUCTS_SELECT);
    // Fallback se a migration 004_invoice_products.sql ainda não foi rodada
    if (error && (error.code === "PGRST200" || /invoice_products/i.test(error.message ?? ""))) {
      const fallback = await buildQuery(INVOICE_BASE_SELECT);
      data = fallback.data;
      error = fallback.error;
    }
    if (error) throw error;

    let rows = (data ?? []) as unknown as Invoice[];
    if (filters?.search?.trim()) {
      const term = filters.search.trim().toLowerCase();
      rows = rows.filter((inv) =>
        [
          inv.invoice_number,
          inv.series,
          inv.access_key,
          inv.client_name,
          inv.notes,
          inv.sale?.sale_number,
          ...(inv.linked_products ?? []).flatMap((lp) => [lp.product?.name, lp.product?.code]),
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(term))
      );
    }

    return rows;
  },

  async getById(id: string): Promise<Invoice | null> {
    const { data, error } = await supabase
      .from("invoices")
      .select(`
        *,
        profile:profiles(id, full_name),
        sale:sales(id, sale_number, client_name, total_usd, total_brl)
      `)
      .eq("id", id)
      .single();
    if (error) return null;
    return data as Invoice;
  },

  async create(payload: CreateInvoicePayload, userId: string): Promise<Invoice> {
    const { data, error } = await supabase
      .from("invoices")
      .insert({
        invoice_number: payload.invoice_number.trim(),
        series: payload.series?.trim() || null,
        access_key: payload.access_key?.replace(/\s+/g, "") || null,
        issue_date: payload.issue_date,
        client_name: payload.client_name?.trim() || null,
        amount: payload.amount,
        currency: payload.currency,
        status: payload.status,
        type: payload.type ?? "exit",
        sale_id: payload.sale_id || null,
        user_id: userId,
        pdf_path: payload.pdf_path ?? null,
        pdf_name: payload.pdf_name ?? null,
        xml_path: payload.xml_path ?? null,
        xml_name: payload.xml_name ?? null,
        image_path: payload.image_path ?? null,
        image_name: payload.image_name ?? null,
        notes: payload.notes?.trim() || null,
      })
      .select(`
        *,
        profile:profiles(id, full_name),
        sale:sales(id, sale_number, client_name, total_usd, total_brl)
      `)
      .single();

    if (error) throw error;
    await auditService.log("CREATE", "invoices", data.id, null, data, userId);
    return data as Invoice;
  },

  async update(id: string, payload: Partial<CreateInvoicePayload>, userId: string): Promise<Invoice> {
    const old = await this.getById(id);
    const updateData: Record<string, unknown> = {};

    if (payload.invoice_number !== undefined) updateData.invoice_number = payload.invoice_number.trim();
    if ("series" in payload) updateData.series = payload.series?.trim() || null;
    if ("access_key" in payload) updateData.access_key = payload.access_key?.replace(/\s+/g, "") || null;
    if (payload.issue_date !== undefined) updateData.issue_date = payload.issue_date;
    if ("client_name" in payload) updateData.client_name = payload.client_name?.trim() || null;
    if (payload.amount !== undefined) updateData.amount = payload.amount;
    if (payload.currency !== undefined) updateData.currency = payload.currency;
    if (payload.status !== undefined) updateData.status = payload.status;
    if (payload.type !== undefined) updateData.type = payload.type;
    if ("sale_id" in payload) updateData.sale_id = payload.sale_id || null;
    if ("notes" in payload) updateData.notes = payload.notes?.trim() || null;
    if ("pdf_path" in payload) updateData.pdf_path = payload.pdf_path ?? null;
    if ("pdf_name" in payload) updateData.pdf_name = payload.pdf_name ?? null;
    if ("xml_path" in payload) updateData.xml_path = payload.xml_path ?? null;
    if ("xml_name" in payload) updateData.xml_name = payload.xml_name ?? null;
    if ("image_path" in payload) updateData.image_path = payload.image_path ?? null;
    if ("image_name" in payload) updateData.image_name = payload.image_name ?? null;

    const { data, error } = await supabase
      .from("invoices")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        profile:profiles(id, full_name),
        sale:sales(id, sale_number, client_name, total_usd, total_brl)
      `)
      .single();

    if (error) throw error;
    await auditService.log("UPDATE", "invoices", id, old, data, userId);
    return data as Invoice;
  },

  async delete(id: string, userId: string): Promise<void> {
    const old = await this.getById(id);
    const { error } = await supabase.from("invoices").delete().eq("id", id);
    if (error) throw error;

    const pathsToRemove = [old?.pdf_path, old?.xml_path, old?.image_path].filter(
      (p): p is string => !!p
    );
    if (pathsToRemove.length > 0) {
      await supabase.storage.from(BUCKET).remove(pathsToRemove).catch(() => {});
    }

    await auditService.log("DELETE", "invoices", id, old, null, userId);
  },

  async syncLinkedProducts(
    invoiceId: string,
    items: SyncInvoiceProductItem[],
    userId: string
  ): Promise<void> {
    const { error: delError } = await supabase
      .from("invoice_products")
      .delete()
      .eq("invoice_id", invoiceId);
    if (delError) throw delError;

    if (items.length > 0) {
      const rows = items.map((item) => ({
        invoice_id: invoiceId,
        product_id: item.product_id,
        quantity: Math.max(1, Math.floor(item.quantity || 1)),
      }));
      const { error: insError } = await supabase.from("invoice_products").insert(rows);
      if (insError) throw insError;
    }

    await auditService.log("UPDATE", "invoices", invoiceId, null, { linked_products: items }, userId);
  },

  async uploadFile(
    file: File,
    invoiceId: string,
    kind: InvoiceFileKind
  ): Promise<{ path: string; name: string }> {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Arquivo muito grande. Máximo 10 MB.");
    }

    const allowed = ALLOWED_MIME_MAP[kind];
    let ext = allowed[file.type];
    let contentType = file.type;

    if (!ext) {
      const lower = file.name.toLowerCase();
      if (kind === "pdf" && lower.endsWith(".pdf")) {
        ext = "pdf";
        contentType = "application/pdf";
      } else if (kind === "xml" && lower.endsWith(".xml")) {
        ext = "xml";
        contentType = "application/xml";
      } else if (kind === "image" && /\.jpe?g$/.test(lower)) {
        ext = "jpg";
        contentType = "image/jpeg";
      } else if (kind === "image" && lower.endsWith(".png")) {
        ext = "png";
        contentType = "image/png";
      } else if (kind === "image" && lower.endsWith(".webp")) {
        ext = "webp";
        contentType = "image/webp";
      }
    }

    if (!ext) {
      throw new Error("Formato de arquivo inválido. Use PDF, XML, JPG, PNG ou WEBP.");
    }

    const path = `${invoiceId}/${kind}.${ext}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { upsert: true, contentType });

    if (error) throw error;
    return { path, name: file.name };
  },

  async getSignedUrl(path: string, expiresInSeconds = 3600): Promise<string> {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, expiresInSeconds);
    if (error || !data?.signedUrl) {
      throw error ?? new Error("Não foi possível gerar link do arquivo.");
    }
    return data.signedUrl;
  },

  async downloadFile(path: string, filename: string): Promise<void> {
    const { data, error } = await supabase.storage.from(BUCKET).download(path);
    if (error || !data) {
      throw error ?? new Error("Não foi possível baixar o arquivo.");
    }
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
