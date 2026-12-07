"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = React.createContext<ConfirmContextValue | null>(null);

/**
 * Accessible Studio Block Confirm Dialog Provider built on Radix UI Dialog.
 * Replaces native window.confirm / window.alert / window.prompt across the entire app.
 */
export function ConfirmDialogProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = React.useState<{
    open: boolean;
    options: ConfirmOptions;
  } | null>(null);
  const resolverRef = React.useRef<((result: boolean) => void) | null>(null);

  const confirm = React.useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setState({ open: true, options });
    });
  }, []);

  const handleClose = React.useCallback((accepted: boolean) => {
    setState((prev) => (prev ? { ...prev, open: false } : null));
    if (resolverRef.current) {
      resolverRef.current(accepted);
      resolverRef.current = null;
    }
  }, []);

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}

      <Dialog.Root
        open={Boolean(state?.open)}
        onOpenChange={(open) => {
          if (!open) handleClose(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-[2px]" />
          <Dialog.Content
            className="fixed left-1/2 bottom-0 sm:bottom-auto sm:top-1/2 z-[101] w-full sm:w-[min(440px,calc(100vw-32px))] -translate-x-1/2 sm:-translate-y-1/2 rounded-t-[24px] sm:rounded-[22px] border-2 border-ink bg-surface p-5 sm:p-6 text-ink shadow-[6px_6px_0_var(--folio-shadow)] focus:outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={
                    state?.options.tone === "danger"
                      ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-red-700 text-white"
                      : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-accent text-accent-ink"
                  }
                >
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <Dialog.Title className="font-heading text-lg font-extrabold text-ink">
                    {state?.options.title}
                  </Dialog.Title>
                  <Dialog.Description className="mt-1.5 text-sm leading-relaxed text-muted">
                    {state?.options.description}
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close dialog"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink hover:bg-surface-alt cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleClose(false)}
              >
                {state?.options.cancelLabel ?? "Cancel"}
              </Button>
              <Button
                type="button"
                variant={state?.options.tone === "danger" ? "danger" : "primary"}
                onClick={() => handleClose(true)}
              >
                {state?.options.confirmLabel ?? "Confirm"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = React.useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within ConfirmDialogProvider");
  }
  return ctx.confirm;
}
