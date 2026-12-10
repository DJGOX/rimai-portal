"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

const Ctx = createContext<(msg: string, tone?: "ok" | "error") => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; tone: "ok" | "error"; id: number } | null>(null);
  const show = useCallback((msg: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now();
    setToast({ msg, tone, id });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
        {toast && (
          <div
            key={toast.id}
            className={`animate-rise rounded-full px-5 py-3 text-sm font-medium shadow-[var(--shadow-lift)] ${
              toast.tone === "ok" ? "bg-night text-white" : "bg-rose text-white"
            }`}
          >
            {toast.msg}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
