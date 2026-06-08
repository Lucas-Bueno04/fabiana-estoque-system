import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersService } from "@/services/usersService";
import type { Profile } from "@/types/database";

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: usersService.list.bind(usersService),
    staleTime: 60_000,
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Pick<Profile, "full_name" | "role" | "active">> }) =>
      usersService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password, fullName, role }: { email: string; password: string; fullName: string; role: "admin" | "user" }) =>
      usersService.createUser(email, password, fullName, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });
}
