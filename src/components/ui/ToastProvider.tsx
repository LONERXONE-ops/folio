"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, tone, message }]);
      const duration = tone === "error" ? 5200 : 3400;
      const timer = setTimeout(() => {
        timers.current.delete(id);
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, duration);
      timers.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  const value: ToastContextValue = {
    toast: push,
    success: useCallback((m: string) => push(m, "success"), [push]),
    error: useCallback((m: string) => push(m, "error"), [push]),
    info: useCallback((m: string) => push(m, "info"), [push]),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-20 right-4 left-4 z-50 flex flex-col items-end gap-2.5 sm:left-auto sm:bottom-5 sm:right-5 sm:w-96 lg:bottom-6 lg:right-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex w-full items-center gap-3 rounded-[16px] border-2 border-ink px-4 py-3 text-sm font-bold shadow-[4px_4px_0_#0A0A0A] folio-fade-up",
              item.tone === "success" && "bg-surface text-ink",
              item.tone === "error" && "bg-red-100 text-red-950",
              item.tone === "info" && "bg-ink text-surface"
            )}
          >
            {item.tone === "success" && (
              <SmileMotif size={26} className="shrink-0" />
            )}
            {item.tone === "error" && (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-700" />
            )}
            {item.tone === "info" && (
              <Info className="h-5 w-5 shrink-0 text-accent" />
            )}
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer",
                item.tone === "info"
                  ? "border-surface/30 text-surface hover:bg-white/10"
                  : "border-ink/25 text-ink hover:bg-canvas"
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
      success: () => {},
      error: () => {},
      info: () => {},
    };
  }
  return ctx;
}
