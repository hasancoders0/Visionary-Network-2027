"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type Confirmation = { title: string; description: ReactNode; confirmLabel?: string };
type RequestConfirmation = (options: Confirmation) => Promise<boolean>;
const DeleteConfirmationContext = createContext<RequestConfirmation | null>(null);

export function DeleteConfirmationProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<Confirmation | null>(null);
  const resolveRef = useRef<((confirmed: boolean) => void) | null>(null);
  const request = useCallback<RequestConfirmation>((next) => {
    if (resolveRef.current) return Promise.resolve(false);
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setOptions(next);
    });
  }, []);
  function finish(confirmed: boolean) {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setOptions(null);
    resolve?.(confirmed);
  }
  return <DeleteConfirmationContext.Provider value={request}>
    {children}
    <ConfirmDialog open={Boolean(options)} title={options?.title ?? "Confirm deletion"}
      description={options?.description} confirmLabel={options?.confirmLabel}
      onCancel={() => finish(false)} onConfirm={() => finish(true)} />
  </DeleteConfirmationContext.Provider>;
}

export function useDeleteConfirmation() {
  const request = useContext(DeleteConfirmationContext);
  if (!request) throw new Error("DeleteConfirmationProvider is required");
  return request;
}
