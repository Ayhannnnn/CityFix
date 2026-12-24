import { Languages } from 'lucide-react';
import { LANGUAGES } from '../i18n';
import { useI18n } from '../hooks/useI18n';

export default function LanguageSwitcher() {
  const { lang, changeLanguage, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t('common.language')}>
      <Languages size={15} aria-hidden="true" />
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          className={lang === l.code ? 'active' : ''}
          onClick={() => changeLanguage(l.code)}
          aria-pressed={lang === l.code}
          title={l.name}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
