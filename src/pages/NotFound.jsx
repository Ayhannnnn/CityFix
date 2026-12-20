import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="not-found">
      <MapPinOff size={48} />
      <h1>{t('notFound.title')}</h1>
      <p className="muted">{t('notFound.text')}</p>
      <div className="hero-actions">
        <Link to="/" className="btn btn-primary">{t('notFound.goHome')}</Link>
        <Link to="/issues" className="btn btn-secondary">{t('nav.browse')}</Link>
      </div>
    </div>
  );
}
