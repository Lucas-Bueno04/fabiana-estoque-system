import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { stockService } from "@/services/stockService";
import type { StockMovementType } from "@/types/database";

export function useStockMovements(filters?: {
  productId?: string;
  type?: StockMovementType;
  from?: string;
  to?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["stock-movements", filters],
    queryFn: () => stockService.listMovements(filters),
    staleTime: 15_000,
  });
}

export function useAddStockMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: stockService.addMovement.bind(stockService),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock-movements"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
