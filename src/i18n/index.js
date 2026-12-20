import az from './az';
import en from './en';
import ru from './ru';

export const LANGUAGES = [
  { code: 'az', label: 'AZ', name: 'Azərbaycanca', locale: 'az-Latn-AZ' },
  { code: 'en', label: 'EN', name: 'English', locale: 'en-GB' },
  { code: 'ru', label: 'RU', name: 'Русский', locale: 'ru-RU' },
];

const DICTIONARIES = { az, en, ru };
export const STORAGE_KEY = 'cityfix-lang';

// Module-level current language, so plain helpers (date formatting) can use it.
let currentLang = 'en';
export const getLang = () => currentLang;
export const setLang = (lang) => { currentLang = DICTIONARIES[lang] ? lang : 'en'; };
export const getLocale = () => LANGUAGES.find((l) => l.code === currentLang)?.locale || 'en-GB';

export function detectLanguage() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && DICTIONARIES[saved]) return saved;
  const browser = (navigator.language || '').toLowerCase();
  if (browser.startsWith('az')) return 'az';
  if (browser.startsWith('ru')) return 'ru';
  return 'en';
}

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict);
}

// translate('details.deleteText', { code: 'CF-00001' })
// Unknown keys are returned unchanged, so plain text (e.g. a server message)
// can be passed through safely.
export function translate(lang, key, vars = {}) {
  if (typeof key !== 'string') return '';
  let value = lookup(DICTIONARIES[lang], key);
  if (value === undefined) value = lookup(en, key);
  if (value === undefined) return key;

  if (typeof value === 'object') {
    const form = new Intl.PluralRules(lang).select(Number(vars.count) || 0);
    value = value[form] ?? value.other;
  }
  return String(value).replace(/\{(\w+)\}/g, (match, name) => (vars[name] ?? match));
}
