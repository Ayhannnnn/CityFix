import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Spinner } from './Loader';
import { useI18n } from '../hooks/useI18n';

export default function ConfirmDialog({
  open, title, message, confirmLabel, danger = false, busy = false, onConfirm, onCancel,
}) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={() => !busy && onCancel()}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className={`modal-icon ${danger ? 'danger' : ''}`}><AlertTriangle size={22} /></div>
        <h3>{title}</h3>
        <p className="muted">{message}</p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel} disabled={busy}>{t('common.cancel')}</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy && <Spinner size={16} />} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
