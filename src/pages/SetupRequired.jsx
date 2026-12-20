import { Settings } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

// Shown when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing.
export default function SetupRequired() {
  const { t } = useI18n();
  return (
    <div className="not-found">
      <Settings size={48} />
      <h1>{t('setup.title')}</h1>
      <p className="muted">{t('setup.text')}</p>
    </div>
  );
}
