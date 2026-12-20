import { Inbox, AlertTriangle, RefreshCw } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

export function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={28} /></div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

// `message` may be a translation key (from getErrorMessage) or plain text.
export function ErrorState({ message, onRetry }) {
  const { t } = useI18n();
  return (
    <div className="empty-state error-state">
      <div className="empty-icon"><AlertTriangle size={28} /></div>
      <h3>{t('common.couldNotLoad')}</h3>
      <p>{t(message)}</p>
      {onRetry && (
        <button className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={16} /> {t('common.tryAgain')}
        </button>
      )}
    </div>
  );
}
