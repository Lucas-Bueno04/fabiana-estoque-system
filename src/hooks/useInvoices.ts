import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  invoicesService,
  type CreateInvoicePayload,
  type InvoiceFileKind,
  type InvoiceFilters,
  type SyncInvoiceProductItem,
} from "@/services/invoicesService";
import { useAuth } from "@/contexts/AuthContext";

export function useInvoices(filters?: InvoiceFilters) {
  return useQuery({
    queryKey: ["invoices", filters],
    queryFn: () => invoicesService.list(filters),
    staleTime: 30_000,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) => invoicesService.create(payload, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreateInvoicePayload> }) =>
      invoicesService.update(id, payload, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useDeleteInvoice() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => invoicesService.delete(id, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useUploadInvoiceFile() {
  return useMutation({
    mutationFn: ({
      file,
      invoiceId,
      kind,
    }: {
      file: File;
      invoiceId: string;
      kind: InvoiceFileKind;
    }) => invoicesService.uploadFile(file, invoiceId, kind),
  });
}

export function useSyncInvoiceProducts() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: ({
      invoiceId,
      items,
    }: {
      invoiceId: string;
      items: SyncInvoiceProductItem[];
    }) => invoicesService.syncLinkedProducts(invoiceId, items, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}
