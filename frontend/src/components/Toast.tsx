import { CheckCircle2, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const TOAST_MS = 4000;
const ToastContext = createContext<(message: string) => void>(() => {});

// Without a provider (for example in a bare test render) showing a toast does nothing.
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const show = useCallback((text: string) => setMessage(text), []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-live="polite">
        {message && (
          <div className="toast">
            <CheckCircle2 size={16} aria-hidden />
            <span>{message}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setMessage(null)}>
              <X size={16} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
