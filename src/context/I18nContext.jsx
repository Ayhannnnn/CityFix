import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { detectLanguage, setLang as setModuleLang, STORAGE_KEY, translate } from '../i18n';

export const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const initial = detectLanguage();
    setModuleLang(initial);
    return initial;
  });

  useEffect(() => {
    setModuleLang(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const changeLanguage = useCallback((next) => {
    setModuleLang(next);
    localStorage.setItem(STORAGE_KEY, next); // UI preference only
    setLangState(next);
  }, []);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  const value = useMemo(() => ({ lang, t, changeLanguage }), [lang, t, changeLanguage]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
