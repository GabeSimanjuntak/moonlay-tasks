import { queryOptions } from "@tanstack/react-query";

import { api } from "@/lib/api-client";

export type User = { id: number; name: string; email: string };

export const usersQuery = queryOptions({
  queryKey: ["users"],
  queryFn: () => api.get<User[]>("/users"),
  staleTime: 5 * 60_000,
});

export const currentUserQuery = queryOptions({
  queryKey: ["me"],
  queryFn: () => api.get<User>("/auth/me"),
  staleTime: 5 * 60_000,
});
