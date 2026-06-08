import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { suppliersService } from "@/services/suppliersService";
import type { Supplier } from "@/types/database";

export function useSuppliers(search?: string) {
  return useQuery({
    queryKey: ["suppliers", search],
    queryFn: () => suppliersService.list(search),
    staleTime: 30_000,
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; notes?: string | null }) =>
      suppliersService.create({
        name: payload.name,
        notes: payload.notes ?? null,
        company_name: null,
        document: null,
        email: null,
        phone: null,
        address: null,
        city: null,
        country: null,
        active: true,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suppliers"] }),
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Supplier> }) =>
      suppliersService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suppliers"] }),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: suppliersService.delete.bind(suppliersService),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suppliers"] }),
  });
}
