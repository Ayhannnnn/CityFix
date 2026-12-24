import { getLocale, getLang } from '../i18n';

export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(getLocale(), {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(getLocale(), {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

// "3 days ago" / "3 дня назад"
export function timeAgo(value) {
  if (!value) return '';
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const units = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  const rtf = new Intl.RelativeTimeFormat(getLang(), { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.trunc(seconds / size), unit);
  }
  return rtf.format(0, 'second');
}

// Returns a translation key or the reporter's real name.
export function reporterName(issue, t) {
  if (issue?.is_demo) return t('reporter.demo');
  return issue?.reporter?.full_name || t('reporter.anonymous');
}

export function formatCoords(lat, lng) {
  if (lat == null || lng == null || lat === '' || lng === '') return '';
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
}
