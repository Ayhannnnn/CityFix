import { createContext, useCallback, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

export const ToastContext = createContext(null);

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };
let nextId = 1;

// Messages can be translation keys ('details.voteAdded') or ready text.
export function ToastProvider({ children }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((item) => item.id !== id));
  }, []);

  const show = useCallback((type, message, duration = 4500) => {
    const id = nextId++;
    setToasts((list) => [...list.slice(-3), { id, type, message }]);
    setTimeout(() => dismiss(id), duration);
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (msg) => show('success', msg),
    error: (msg) => show('error', msg, 6500),
    info: (msg) => show('info', msg),
  }), [show]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((item) => {
          const Icon = ICONS[item.type];
          return (
            <div key={item.id} className={`toast toast-${item.type}`}>
              <Icon size={20} className="toast-icon" />
              <span className="toast-message">{t(item.message)}</span>
              <button className="toast-close" onClick={() => dismiss(item.id)} aria-label={t('common.dismiss')}>
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
