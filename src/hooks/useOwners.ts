import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ownersService, type CreateOwnerPayload } from "@/services/ownersService";
import { useAuth } from "@/contexts/AuthContext";

export function useOwners(activeOnly = false) {
  return useQuery({
    queryKey: ["owners", { activeOnly }],
    queryFn: () => ownersService.list(activeOnly),
    staleTime: 60_000,
  });
}

export function useCreateOwner() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (payload: CreateOwnerPayload) => ownersService.create(payload, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owners"] }),
  });
}

export function useUpdateOwner() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreateOwnerPayload> }) =>
      ownersService.update(id, payload, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owners"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useDeleteOwner() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => ownersService.delete(id, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owners"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
