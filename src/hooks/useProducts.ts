import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { productsService, type ProductFilters } from "@/services/productsService";
import type { Product } from "@/types/database";
import { useAuth } from "@/contexts/AuthContext";

export function useProducts(filters?: ProductFilters) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: () => productsService.list(filters),
    staleTime: 30_000,
  });
}

export function useProductCategories() {
  return useQuery({
    queryKey: ["product-categories"],
    queryFn: () => productsService.listCategories(),
    staleTime: 60_000,
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => productsService.getById(id),
    enabled: !!id,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (payload: Parameters<typeof productsService.create>[0]) =>
      productsService.create({
        ...payload,
        created_by: payload.created_by !== undefined ? payload.created_by : user?.id ?? null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["owners"] });
    },
  });
}

export function useAssignProductOwner() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: ({ productIds, ownerId }: { productIds: string[]; ownerId: string }) =>
      productsService.assignOwner(productIds, ownerId, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["owners"] });
    },
  });
}

export function useAssignOwnerToUnassigned() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (ownerId: string) =>
      productsService.assignOwnerToUnassigned(ownerId, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["owners"] });
    },
  });
}

export function useAssignProductCreator() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: ({ productIds, creatorUserId }: { productIds: string[]; creatorUserId: string }) =>
      productsService.assignCreatedBy(productIds, creatorUserId, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useAssignCreatorToUnassigned() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (creatorUserId: string) =>
      productsService.assignCreatedByToUnassigned(creatorUserId, user!.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Product> }) =>
      productsService.update(id, payload, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
      qc.invalidateQueries({ queryKey: ["owners"] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: string) => productsService.delete(id, user!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["owners"] });
    },
  });
}

export function useUploadProductImage() {
  return useMutation({
    mutationFn: ({ file, productId }: { file: File; productId: string }) =>
      productsService.uploadImage(file, productId),
  });
}
