"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ButtonClickFeedback } from "@/components/ui/button-click-feedback";
import { DeleteConfirmationProvider } from "@/components/ui/delete-confirmation-provider";

export function Providers({ children }: Readonly<{ children: ReactNode }>) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: false } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ButtonClickFeedback/>
      <DeleteConfirmationProvider>{children}</DeleteConfirmationProvider>
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
