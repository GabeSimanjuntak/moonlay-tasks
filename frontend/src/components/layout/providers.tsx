"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Toaster } from "sonner";

import { ApiError } from "@/lib/api-client";

function isSessionExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

function createQueryClient(onSessionExpired: () => void): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (isSessionExpired(error)) onSessionExpired();
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // Retrying cannot fix a rejected request, only a server or network problem.
        retry: (count, error) =>
          count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => createQueryClient(() => router.replace("/login?expired=1")));
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{ style: { fontFamily: "inherit", fontSize: "0.875rem" } }}
      />
    </QueryClientProvider>
  );
}
