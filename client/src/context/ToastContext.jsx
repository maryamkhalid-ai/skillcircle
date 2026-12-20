import { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';

const ToastCtx = createContext(null);

// Small pop-up messages in the bottom-right corner
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const close = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((message, variant = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, message, variant }]);
    setTimeout(() => close(id), 4000);
  }, [close]);
  const error = useCallback((e) => toast(e?.message || String(e), 'error'), [toast]);

  return (
    <ToastCtx.Provider value={{ toast, error }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.variant === 'error' ? 'error' : ''}`}>
            <span>{t.message}</span>
            <button type="button" onClick={() => close(t.id)} aria-label="Close"><X size={16} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
