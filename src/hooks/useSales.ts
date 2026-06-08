import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { salesService, type CreateSalePayload } from "@/services/salesService";
import { useAuth } from "@/contexts/AuthContext";

export function useSales(filters?: { from?: string; to?: string; sellerId?: string; partnerId?: string }) {
  return useQuery({
    queryKey: ["sales", filters],
    queryFn: () => salesService.list(filters),
    staleTime: 15_000,
  });
}

export function useSale(id: string) {
  return useQuery({
    queryKey: ["sale", id],
    queryFn: () => salesService.getById(id),
    enabled: !!id,
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (payload: CreateSalePayload) => salesService.create(payload, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["stock-movements"] });
    },
  });
}

export function useDeleteSale() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => salesService.delete(id, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
